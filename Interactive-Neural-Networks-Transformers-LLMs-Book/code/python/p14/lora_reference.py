"""IV56 canonical numerical mechanisms and public helpers — ALL EXECUTION UNRUN.

NumPy only stores arrays. Every arithmetic primitive below uses Python floats
in the declared order. Public projections bind the owner-adopted inventory to retained numerical
evidence. Read all four adjacent project files; imports and queries run no checks.
"""
from copy import deepcopy
import importlib.util
import sys
from pathlib import Path
from types import MappingProxyType

import numpy as np

# Load one actual IV55 module, which in turn loads its actual adjacent mechanism.
# Reusing this identity avoids a second NumericalFault class or duplicate loader.
_spec = importlib.util.spec_from_file_location(
    "_p14_iv56_iv55", Path(__file__).resolve().with_name("iv55.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent iv55.py")
_iv55 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_iv55)
_transfer = _iv55._reference
NumericalFault = _iv55.NumericalFault

RAW_KEYS = ("rank", "alpha", "initialization", "updates", "eta")
DEFAULT_IV56 = MappingProxyType(dict(rank=1, alpha=1, initialization=0, updates=1, eta=0.5))


def lora_state(value):
    """Raw five-field replacement: structure, ALL finite numbers, then domains."""
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if len(value) != 5 or any(type(key) is not str for key in value) or set(value) != set(RAW_KEYS):
        raise NumericalFault("INVALID_INPUT", "state must have exactly rank, alpha, initialization, updates, eta as own fields.")
    saved = {key: value[key] for key in RAW_KEYS}
    for key in RAW_KEYS:
        _transfer._number(saved[key], key)
    for key in ("rank", "alpha"):
        if saved[key] not in (1, 2):
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer 1 or 2.")
    if saved["initialization"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "initialization must be numeric 0 or 1.")
    if not 0 <= saved["updates"] <= 3 or int(saved["updates"]) != saved["updates"]:
        raise NumericalFault("INVALID_INPUT", "updates must be an integer from 0 to 3.")
    if not 0.0 <= saved["eta"] <= 2.0:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 2.")
    return dict(rank=int(saved["rank"]), alpha=int(saved["alpha"]),
                initialization=int(saved["initialization"]), updates=int(saved["updates"]),
                eta=float(saved["eta"]))


def _rank(value):
    # Rank is a dimension selector: its finite/domain guards precede ALL shapes.
    _transfer._number(value, "rank")
    if value not in (1, 2):
        raise NumericalFault("INVALID_INPUT", "rank must be an integer 1 or 2.")
    return int(value)


def _evaluate(base, A, B, data, rank, alpha):
    """Materialize RN(W0 + c RN(BA)), then use the actual IV55 ADAPT readout."""
    stored_A = np.array(A, dtype=np.float64).reshape((rank, 2))
    stored_B = np.array(B, dtype=np.float64).reshape((2, rank))
    scale = _transfer._finite(float(alpha) / float(rank), "LoRA scale")
    product, delta, weights, materialization = [], [], [], []
    for output in range(2):
        for feature in range(2):
            total, terms = 0.0, []
            for k in range(rank):
                left, right = float(stored_B[output, k]), float(stored_A[k, feature])
                term = _transfer._finite(left * right, "LoRA product term")
                old = total
                total = _transfer._finite(old + term, "LoRA product sum")
                terms.append(dict(k=k, B=left, A=right, product=term, old=old, total=total))
            scaled = _transfer._finite(scale * total, "LoRA scaled product")
            coordinate = 2 * output + feature
            effective = _transfer._finite(base[coordinate] + scaled, "LoRA effective weight")
            product.append(total)
            delta.append(scaled)
            weights.append(effective)
            materialization.append(dict(coordinate=coordinate, output=output, feature=feature,
                                        initialSum=0.0, terms=terms, product=total, scale=scale,
                                        delta=scaled, base=base[coordinate], weight=effective))
    # This is the accepted mechanism, not W0*phi + c*B*(A*phi).
    readout = _iv55.evaluate_transfer(weights, data, 1, [1, 1, 1, 1])
    G = readout["mathematicalGradient"]
    gradient_A, gradient_B, contractions_A, contractions_B = [], [], [], []
    for k in range(rank):
        for feature in range(2):
            total, terms = 0.0, []
            for output in range(2):
                left, right = float(stored_B[output, k]), G[2 * output + feature]
                term = _transfer._finite(left * right, "LoRA A gradient term")
                old = total
                total = _transfer._finite(old + term, "LoRA A gradient sum")
                terms.append(dict(index=output, left=left, right=right, product=term, old=old, total=total))
            gradient = _transfer._finite(scale * total, "LoRA A gradient")
            gradient_A.append(gradient)
            contractions_A.append(dict(coordinate=2 * k + feature, initialSum=0.0,
                                       terms=terms, sum=total, scale=scale, gradient=gradient))
    for output in range(2):
        for k in range(rank):
            total, terms = 0.0, []
            for feature in range(2):
                left, right = G[2 * output + feature], float(stored_A[k, feature])
                term = _transfer._finite(left * right, "LoRA B gradient term")
                old = total
                total = _transfer._finite(old + term, "LoRA B gradient sum")
                terms.append(dict(index=feature, left=left, right=right, product=term, old=old, total=total))
            gradient = _transfer._finite(scale * total, "LoRA B gradient")
            gradient_B.append(gradient)
            contractions_B.append(dict(coordinate=output * rank + k, initialSum=0.0,
                                       terms=terms, sum=total, scale=scale, gradient=gradient))
    # Real-expression derivatives at saved words, not derivatives of rounding.
    return dict(base=base[:], A=A[:], B=B[:], data=[row[:] for row in data],
                rank=rank, alpha=alpha, scale=scale, product=product, delta=delta,
                weights=weights, readout=readout, gradientA=gradient_A, gradientB=gradient_B,
                materialization=materialization, contractionsA=contractions_A, contractionsB=contractions_B)


def _evaluation_inputs(base_value, A_value, B_value, data_value, rank_value, alpha_value):
    """Ambient coherent finite arrays accepted; no learned-state/origin brand."""
    rank = _rank(rank_value)
    base = _transfer._vector(base_value, 4, "base")
    A = _transfer._vector(A_value, 2 * rank, "A")
    B = _transfer._vector(B_value, 2 * rank, "B")
    data = _transfer._data(data_value)
    groups = [("base", base), ("A", A), ("B", B),
              *[(f"data[{i}]", row) for i, row in enumerate(data)]]
    _transfer._numbers(groups)
    _transfer._number(alpha_value, "alpha")
    # All captured numbers, including representability, precede alpha policy.
    converted = _transfer._binary64(groups)
    if alpha_value not in (1, 2):
        raise NumericalFault("INVALID_INPUT", "alpha must be an integer 1 or 2.")
    return converted[0], converted[1], converted[2], converted[3:], rank, int(alpha_value)


def evaluate_lora_mechanics(base_value, A_value, B_value, data_value, rank_value, alpha_value):
    """Retained FIRST arithmetic after the shared complete input boundary."""
    return _evaluate(*_evaluation_inputs(base_value, A_value, B_value, data_value, rank_value, alpha_value))


def _sgd(A, B, gradient_A, gradient_B, rank, eta):
    rows, proposed_A, proposed_B = [], [], []
    for factor, (old_factor, gradient_factor, proposed) in enumerate(
            ((A, gradient_A, proposed_A), (B, gradient_B, proposed_B))):
        for coordinate in range(2 * rank):
            old, gradient = old_factor[coordinate], gradient_factor[coordinate]
            delta = _transfer._finite(eta * gradient, "LoRA SGD delta")
            value = _transfer._finite(old - delta, "LoRA SGD proposed")
            proposed.append(value)
            rows.append(dict(factor=factor, coordinate=coordinate, old=old, gradient=gradient,
                             eta=eta, delta=delta, proposed=value))
    # Every A AND B proposal is finished before either factor is published.
    committed_A, committed_B = proposed_A[:], proposed_B[:]
    for row in rows:
        row["committed"] = (committed_A if row["factor"] == 0 else committed_B)[row["coordinate"]]
    return dict(A=committed_A, B=committed_B, coordinates=rows)


def _sgd_inputs(A_value, B_value, gradient_A_value, gradient_B_value, rank_value, eta_value):
    """Accept arbitrary finite gradients; coherence belongs to the caller."""
    rank = _rank(rank_value)
    A = _transfer._vector(A_value, 2 * rank, "A")
    B = _transfer._vector(B_value, 2 * rank, "B")
    gradient_A = _transfer._vector(gradient_A_value, 2 * rank, "gradientA")
    gradient_B = _transfer._vector(gradient_B_value, 2 * rank, "gradientB")
    groups = [("A", A), ("B", B), ("gradientA", gradient_A), ("gradientB", gradient_B)]
    _transfer._numbers(groups)
    _transfer._number(eta_value, "eta")
    converted = _transfer._binary64(groups)
    if not 0.0 <= eta_value <= 2.0:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 2.")
    return (*converted, rank, float(eta_value))


def lora_sgd_mechanics(A_value, B_value, gradient_A_value, gradient_B_value, rank_value, eta_value):
    """Retained FIRST simultaneous proposals after the shared input boundary."""
    return _sgd(*_sgd_inputs(A_value, B_value, gradient_A_value, gradient_B_value, rank_value, eta_value))


def mechanics_experiment(value):
    """Actually PRE2 from zero, freeze its copy, then evaluate/update both factors."""
    state = lora_state(value)
    prepared_data = _iv55.fixed_data()
    data = prepared_data["data"]
    weights, pre_stages, pre_transitions = [0.0, 0.0, 0.0, 0.0], [], []
    for stage in range(3):
        evaluated = _iv55.evaluate_transfer(weights, data, 0, [1, 1, 1, 1])
        evaluated.update(stage=stage, diagnosticOnly=int(stage == 2))
        pre_stages.append(evaluated)
        if stage < 2:
            transition = _iv55.transfer_sgd(weights, evaluated["mathematicalGradient"],
                                            evaluated["effectiveGradient"], [1, 1, 1, 1], 0.5)
            pre_transitions.append(transition)
            weights = transition["weights"][:]
    base = pre_stages[-1]["weights"][:]
    rank = state["rank"]
    A, B = [0.0] * (2 * rank), [0.0] * (2 * rank)
    if state["initialization"] == 0:
        for k in range(rank):
            A[2 * k + k] = 1.0
    initial_A, initial_B = A[:], B[:]
    stages, transitions = [], []
    for stage in range(state["updates"] + 1):
        evaluated = evaluate_lora_mechanics(base, A, B, data, rank, state["alpha"])
        evaluated.update(stage=stage, diagnosticOnly=int(stage == state["updates"]))
        stages.append(evaluated)
        if stage < state["updates"]:
            transition = lora_sgd_mechanics(A, B, evaluated["gradientA"], evaluated["gradientB"],
                                           rank, state["eta"])
            transitions.append(transition)
            A, B = transition["A"][:], transition["B"][:]
    pre = dict(initialWeights=[0.0, 0.0, 0.0, 0.0], task=0, mask=[1, 1, 1, 1], eta=0.5,
               stages=pre_stages, transitions=pre_transitions)
    adapter = dict(initialA=initial_A, initialB=initial_B, stages=stages, transitions=transitions)
    return deepcopy(dict(state=state, data=data, construction=prepared_data["construction"], pre=pre,
                         preparedCopy=dict(sourceWeights=pre_stages[-1]["weights"][:], weights=base[:]),
                         base=base, adapter=adapter))


# Exact literal metadata from the adopted model, never parsed from TypeScript.
_STEP_PROSE = {
    "materialize": (
        "Materialize one effective readout coordinate",
        "scale=alpha/rank once before coordinate0; term_k=B[o,k]*A[k,i]; sum starts at +0 and adds term_k in increasing k; product=sum; delta=scale*product; weight=base+delta",
        "Multiply each old factor pair separately, then add in rank order from floating positive zero. Scale the completed contraction and add the frozen base entry. The readout will use this saved matrix, so no alternative factor-forward expression can change the rounding order. The base is copied, never optimized."),
    "gradientA": (
        "Apply the chain rule to one A coordinate",
        "term_o=B[o,k]*G_W[o,i]; sum starts at +0 and adds output0 then output1; contraction=sum; gradient=scale*contraction",
        "Changing A changes the effective matrix through the same old B. Contract the two saved readout derivatives with that B column, then scale once after the sum. These are real-expression derivatives evaluated at the saved words, not derivatives of the rounding map. A zero B makes this contraction zero."),
    "gradientB": (
        "Apply the chain rule to one B coordinate",
        "term_i=G_W[o,i]*A[k,i]; sum starts at +0 and adds feature0 then feature1; contraction=sum; gradient=scale*contraction",
        "Changing B changes the effective matrix through the same old A. Multiply the saved readout derivatives by that A row, add both terms, and only then apply scale. No A proposal has been made. When both old factors are zero, both factor gradients vanish even though the readout derivative can be nonzero."),
    "coordinate": (
        "Propose one factor coordinate from the unchanged old state",
        "delta=eta*gradient; proposed=old-delta; committed=proposed at the later simultaneous factor commit",
        "All A proposals precede all B proposals, but neither factor is published until both are complete. Every multiplication and subtraction takes place even for eta positive or negative zero. W0 has no optimizer proposal; gradients are supplied from one coherent old evaluation."),
    "commit": (
        "Publish both complete factor proposals together",
        "nextA=[all proposed A coordinates]; nextB=[all proposed B coordinates]; publish the pair simultaneously",
        "One optimizer step commits this pair. Neither gradient used an updated factor. The next stage rematerializes the effective matrix and performs a complete new evaluation. The final requested stage has diagnostics and no additional commit."),
}


class _Trace:
    """Canonical structural observer; no origin brand is required by helpers."""
    def __init__(self):
        self.steps = []
        self._ids = set()

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        if type(identifier) is not str or not identifier or identifier in self._ids:
            raise NumericalFault("INVALID_INPUT", "Trace IDs must be nonempty and unique.")
        for key, value in [*inputs.items(), *outputs.items()]:
            if type(value) not in (int, float) or not -sys.float_info.max <= value <= sys.float_info.max:
                raise NumericalFault("NONFINITE", f"{key} must be finite.")
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 operations are supported.")
        self.steps.append(deepcopy(dict(id=identifier, label=label, equation=equation,
                                        explanation=explanation, inputs=inputs, outputs=outputs)))
        self._ids.add(identifier)


def transfer_trace():
    return _Trace()


def _scope(prefix):
    import re
    if type(prefix) is not str or re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", prefix) is None:
        raise NumericalFault("INVALID_INPUT", "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.")


def _step(trace, identifier, family, inputs, outputs):
    trace.add(identifier, *_STEP_PROSE[family], inputs, outputs)


def _tensor(identifier, shape, axes, values, provenance):
    return dict(id=identifier, shape=shape[:], axes=axes[:], dtype="float64",
                values=values[:], provenance=provenance, precision=8)


def _readout_records(evaluated, data, prefix, trace):
    steps = []
    tensors = _iv55._evaluation_records(evaluated, data, prefix, steps)
    for step in steps:
        trace.add(step["id"], step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    return dict(weights=evaluated["weights"][:], predictions=evaluated["predictions"][:],
                trainHalfMSE=evaluated["trainHalfMSE"], validationHalfMSE=evaluated["validationHalfMSE"],
                mathematicalGradient=evaluated["mathematicalGradient"][:],
                effectiveGradient=evaluated["effectiveGradient"][:], mask=evaluated["mask"][:], tensors=tensors)


def _evaluation_records(evaluated, data, prefix, trace):
    """Project retained FIRST operands; no numerical contraction is recomputed."""
    rank, alpha, scale = evaluated["rank"], evaluated["alpha"], evaluated["scale"]
    product_rows, rows_A, rows_B = [], [], []
    for row in evaluated["materialization"]:
        coordinate = row["coordinate"]
        inputs = dict(coordinate=coordinate, output=row["output"], feature=row["feature"],
                      rank=rank, alpha=alpha, scale=scale, base=row["base"], initialSum=row["initialSum"])
        outputs = dict(scale=scale) if coordinate == 0 else {}
        for k, term in enumerate(row["terms"]):
            inputs[f"b{k}"], inputs[f"a{k}"] = term["B"], term["A"]
            outputs[f"product{k}"], outputs[f"sum{k}"] = term["product"], term["total"]
            product_rows.extend(term[key] for key in ("product", "old", "total"))
        outputs.update(product=row["product"], delta=row["delta"], weight=row["weight"])
        _step(trace, f"{prefix}_materialize_{coordinate}", "materialize", inputs, outputs)
    readout = _readout_records(evaluated["readout"], data, f"{prefix}_readout", trace)
    for factor, rows, stored_rows in (("A", evaluated["contractionsA"], rows_A),
                                      ("B", evaluated["contractionsB"], rows_B)):
        for coordinate, row in enumerate(rows):
            inputs = (dict(coordinate=coordinate, k=coordinate // 2, feature=coordinate % 2)
                      if factor == "A" else dict(coordinate=coordinate, output=coordinate // rank, k=coordinate % rank))
            inputs.update(scale=scale, initialSum=row["initialSum"])
            outputs = {}
            for index, term in enumerate(row["terms"]):
                left, right = ("b", "g") if factor == "A" else ("g", "a")
                inputs[f"{left}{index}"], inputs[f"{right}{index}"] = term["left"], term["right"]
                outputs[f"product{index}"], outputs[f"sum{index}"] = term["product"], term["total"]
                stored_rows.extend(term[key] for key in ("product", "old", "total"))
            outputs.update(contraction=row["sum"], gradient=row["gradient"])
            _step(trace, f"{prefix}_gradient{factor}_{coordinate}", f"gradient{factor}", inputs, outputs)
    tensors = [
        _tensor(f"{prefix}_Base", [2, 2], ["Output", "Feature"], evaluated["base"], "Exact floating-word copy of the frozen base supplied to this evaluation; no base optimizer proposal."),
        _tensor(f"{prefix}_A", [rank, 2], ["Rank", "Feature"], evaluated["A"], "Detached actual old A factor in rank-major then feature order."),
        _tensor(f"{prefix}_B", [2, rank], ["Output", "Rank"], evaluated["B"], "Detached actual old B factor in output-major then rank order."),
        _tensor(f"{prefix}_ProductRows", [2, 2, rank, 3], ["Output", "Feature", "Rank", "ContractionField"], product_rows, "Actual product,oldSum,sum for BA; coordinate-major, increasing rank; every accumulator starts at floating positive zero."),
        _tensor(f"{prefix}_Product", [2, 2], ["Output", "Feature"], evaluated["product"], "Actual separately rounded BA entries after their ordered contractions; no numerical rank certificate."),
        _tensor(f"{prefix}_Delta", [2, 2], ["Output", "Feature"], evaluated["delta"], "Actual scale times completed BA entries; structural exact-real rank(cBA)<=r does not certify the exact rank of these rounded words."),
        _tensor(f"{prefix}_Weights", [2, 2], ["Output", "Feature"], evaluated["weights"], "Actual base+delta entries, materialized before the unchanged IV55 ADAPT evaluation."),
        *deepcopy(readout["tensors"]),
        _tensor(f"{prefix}_GradientRowsA", [rank, 2, 2, 3], ["Rank", "Feature", "Output", "ContractionField"], rows_A, "Actual product,oldSum,sum for B-transpose times the same saved G_W; output0 then output1; scale applied only after each contraction."),
        _tensor(f"{prefix}_GradientRowsB", [2, rank, 2, 3], ["Output", "Rank", "Feature", "ContractionField"], rows_B, "Actual product,oldSum,sum for the same saved G_W times A-transpose; feature0 then feature1; scale applied only after each contraction."),
        _tensor(f"{prefix}_GradientA", [rank, 2], ["Rank", "Feature"], evaluated["gradientA"], "Actual scale*(B-transpose G_W), computed entirely from old factors and saved materialized readout errors."),
        _tensor(f"{prefix}_GradientB", [2, rank], ["Output", "Rank"], evaluated["gradientB"], "Actual scale*(G_W A-transpose), computed entirely from the same old factors and readout errors."),
    ]
    return dict(base=evaluated["base"][:], A=evaluated["A"][:], B=evaluated["B"][:], rank=rank, alpha=alpha,
                scale=scale, product=evaluated["product"][:], delta=evaluated["delta"][:], weights=evaluated["weights"][:],
                readout=readout, gradientA=evaluated["gradientA"][:], gradientB=evaluated["gradientB"][:], tensors=tensors)


def evaluate_lora(base_value, A_value, B_value, data_value, rank_value, alpha_value, trace, prefix):
    """Public thirteen-field helper, with the dimension/numeric/prefix boundary."""
    captured = _evaluation_inputs(base_value, A_value, B_value, data_value, rank_value, alpha_value)
    _scope(prefix)
    return _evaluation_records(_evaluate(*captured), captured[3], prefix, trace)


def _update_records(transition, rank, prefix, trace):
    rows_A, rows_B = [], []
    for row in transition["coordinates"]:
        factor, coordinate = row["factor"], row["coordinate"]
        name = "A" if factor == 0 else "B"
        inputs = {key: row[key] for key in ("factor", "coordinate", "old", "gradient", "eta")}
        outputs = {key: row[key] for key in ("delta", "proposed", "committed")}
        _step(trace, f"{prefix}_{name}_{coordinate}", "coordinate", inputs, outputs)
        (rows_A if factor == 0 else rows_B).extend(row[key] for key in ("old", "gradient", "delta", "proposed", "committed"))
    inputs, outputs = {}, {}
    for factor in ("A", "B"):
        offset = 0 if factor == "A" else 2 * rank
        inputs.update({f"old{factor}{i}": transition["coordinates"][offset + i]["old"] for i in range(2 * rank)})
        outputs.update({f"{factor}{i}": value for i, value in enumerate(transition[factor])})
    _step(trace, f"{prefix}_commit", "commit", inputs, outputs)
    return dict(A=transition["A"][:], B=transition["B"][:], tensors=[
        _tensor(f"{prefix}_UpdateA", [rank, 2, 5], ["Rank", "Feature", "FactorUpdateField"], rows_A, "Actual old,gradient,delta,proposed,committed for every A coordinate; committed copies the proposal published with all B proposals."),
        _tensor(f"{prefix}_UpdateB", [2, rank, 5], ["Output", "Rank", "FactorUpdateField"], rows_B, "Actual old,gradient,delta,proposed,committed for every B coordinate; all gradients belong to the same old A/B pair."),
    ])


def lora_sgd(A_value, B_value, gradient_A_value, gradient_B_value, rank_value, eta_value, trace, prefix):
    """Public three-field update, retaining all proposals and the pair commit."""
    captured = _sgd_inputs(A_value, B_value, gradient_A_value, gradient_B_value, rank_value, eta_value)
    _scope(prefix)
    return _update_records(_sgd(*captured), captured[4], prefix, trace)
