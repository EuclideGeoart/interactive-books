"""IV11: a real binary64 central-difference sweep, with explicit invalid rows."""
from optimizer_reference import finite, optimizer_state, guarded, OptimizerTrace, tensor, run

DEFAULT_IV11 = {"theta": 1, "y": 0, "mode": 0, "epsilon": 1 / 8}


def loss(theta, y, mode):
    prediction = finite(theta * theta, "theta squared") if mode == 0 else max(0, theta)
    error = finite(prediction - y, "prediction minus target")
    return finite(finite(error * error, "error squared") / 2, "half-square loss")


@guarded
def derive_iv11(state):
    """epsilon is selected h; sweep powers 10^-1..10^-16 plus that h if distinct."""
    s = optimizer_state(state, DEFAULT_IV11,
                        {"theta": (-10, 10), "y": (-10, 10), "mode": (0, 1), "epsilon": (1e-16, 1)}, ("mode",))
    trace = OptimizerTrace(s)
    theta, y, mode = s["theta"], s["y"], s["mode"]
    prediction = finite(theta * theta, "theta squared") if mode == 0 else max(0, theta)
    error = finite(prediction - y, "error")
    analytic = finite(finite(2 * theta, "2 theta") * error, "quartic derivative") if mode == 0 else error if theta > 0 else 0
    trace.add("baseline", "Evaluate the loss and independent analytical rule", "L=(prediction-y)^2/2",
              "At ReLU zero the selected backward slope is 0, not a unique activation derivative. The composed loss at y=0 is differentiable, but the activation-boundary diagnostic remains conservative.",
              {"theta": theta, "y": y, "mode": mode},
              {"prediction": prediction, "error": error, "loss": loss(theta, y, mode), "analyticGradient": analytic})
    sweep = [float(f"1e-{k}") for k in range(1, 17)]
    if s["epsilon"] not in sweep:
        sweep.append(s["epsilon"])
    sweep.sort(reverse=True)
    comparisons, selected = [], {}
    for index, h in enumerate(sweep):
        # Do not clip perturbations to the starting editor's parameter bounds.
        plus, minus = finite(theta + h, "theta plus h"), finite(theta - h, "theta minus h")
        loss_plus, loss_minus = loss(plus, y, mode), loss(minus, y, mode)
        resolved = int(plus != theta and minus != theta)
        boundary = int(mode == 1 and (theta == 0 or plus == 0 or minus == 0 or (minus < 0 < plus)))
        valid = int(resolved == 1 and boundary == 0)
        row = {"h": h, "thetaPlus": plus, "thetaMinus": minus, "lossPlus": loss_plus, "lossMinus": loss_minus,
               "stepResolved": resolved, "activationBoundary": boundary, "comparisonValid": valid, "selected": int(h == s["epsilon"])}
        if mode == 0:
            row["truncationMagnitude"] = abs(finite(finite(2 * theta, "2 theta") * finite(h * h, "h squared"), "exact truncation contribution"))
        if resolved:
            row["central"] = finite(finite(loss_plus - loss_minus, "loss difference") / finite(2 * h, "2h"), "central difference")
        if valid:
            row["absResidual"] = abs(finite(row["central"] - analytic, "central minus analytical"))
            comparisons.extend([h, row["absResidual"]])
        explanation = "Step unresolved: at least one perturbation rounded back to theta; estimate and residual omitted." if not resolved else "Activation boundary: central is a secant only; accepted residual omitted." if boundary else "Resolved smooth comparison; binary64 residual is not a pass. Quartic truncation is an independent real-arithmetic magnitude."
        trace.add(f"sweep_{index}", f"{'Selected h: ' if row['selected'] else ''}epsilon sweep h={h}",
                  "central=(lossPlus-lossMinus)/(2h); residual only on resolved smooth intervals", explanation,
                  {"theta": theta, "y": y, "mode": mode, "h": h, "analyticGradient": analytic}, row)
        if row["selected"]:
            selected = row
    summary = {"analyticGradient": analytic, "selectedH": s["epsilon"], "loss": trace.outputs["loss"],
               "selectedComparisonValid": selected["comparisonValid"]}
    tensors = [tensor("sweepH", [len(sweep), 1], ["sweep_row", "column"], sweep,
                      "Decimal-parsed 1e-k, k=1..16, plus selected h if distinct; descending order.")]
    if comparisons:
        tensors.append(tensor("smoothResiduals", [len(comparisons) // 2, 2],
                              ["valid_sweep_row", "h_and_absolute_residual"], comparisons,
                              "Only resolved smooth rows, stored [h,absResidual]."))
    result = trace.result(summary, tensors)
    result["outputs"].update({"selected" + key[0].upper() + key[1:]: value for key, value in selected.items()})
    return result


if __name__ == "__main__":
    run(derive_iv11, DEFAULT_IV11)
