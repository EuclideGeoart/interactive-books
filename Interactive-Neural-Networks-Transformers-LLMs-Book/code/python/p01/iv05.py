"""IV-05: samplewise losses with explicit sum/mean reduction and stable logits."""
import numpy as np
from reference import validate, choice, finite, guarded, tensor, step, result, run

DEFAULT_IV05 = {"mode": 0, "reduction": 0, "p0": 0.25, "p1": -0.75, "y0": 0, "y1": 1,
                "z0": 0, "z1": 0, "a0": 0, "a1": 0, "a2": 0, "class0": 0, "class1": 1}


@guarded
def derive_iv05(state):
    """Never take log of a rounded softmax probability to compute NLL."""
    s = validate(state, DEFAULT_IV05, {key: (-1000, 1000) for key in ["z0", "z1", "a0", "a1", "a2"]})
    choice(s["mode"], [0, 1, 2], "mode")
    choice(s["reduction"], [0, 1], "reduction")
    for key in ["class0", "class1"]:
        choice(s[key], [0, 1, 2], key)
    mode, reduction = int(s["mode"]), int(s["reduction"])
    if mode == 1:
        choice(s["y0"], [0, 1], "binary y0")
        choice(s["y1"], [0, 1], "binary y1")
    targets = [s["class0"], s["class1"]] if mode == 2 else [s["y0"], s["y1"]]
    scoreRows = ([[s["a0"], s["a1"], s["a2"]], [s["a2"], s["a1"], s["a0"]]] if mode == 2 else
                 [[s["p0"] if mode == 0 else s["z0"]], [s["p1"] if mode == 0 else s["z1"]]])
    steps, losses, probabilities = [], [], []
    for sample in range(2):
        target = targets[sample]
        if mode == 0:
            prediction = scoreRows[sample][0]
            error = finite(prediction - target, "squared error")
            square = finite(error * error, "error square")
            value = finite(square / np.float64(2), "half-squared loss")
            steps.append(step(f"squared-{sample}", f"Half-squared error: sample {sample}", "error=prediction-target; sampleLoss=error*error/2", "A real target is compared to a real prediction.", {"prediction": prediction, "target": target}, {"error": error, "square": square, "sampleLoss": value}))
        elif mode == 1:
            z = scoreRows[sample][0]
            positive = finite(np.float64(z if z > 0 else 0), "positive logit")
            targetProduct = finite(z * target, "logit times target")
            linear = finite(positive - targetProduct, "BCE linear term")
            negativeMagnitude = finite(-np.abs(z), "negative logit magnitude")
            expTerm = finite(np.exp(negativeMagnitude), "BCE exponential")
            correction = finite(np.log1p(expTerm), "BCE log1p")
            value = finite(linear + correction, "BCE loss")
            steps.append(step(f"bce-{sample}", f"Stable binary cross-entropy: sample {sample}", "sampleLoss=max(z,0)-z*target+log1p(exp(-abs(z)))", "The target is binary; a finite tail may underflow in stored arithmetic.", {"z": z, "target": target}, {"positive": positive, "targetProduct": targetProduct, "linear": linear, "negativeMagnitude": negativeMagnitude, "expTerm": expTerm, "correction": correction, "sampleLoss": value}))
        else:
            row = scoreRows[sample]
            maximum = max(row)
            terms, denominator = [], np.float64(0)
            for category in range(3):
                logit = row[category]
                shifted = finite(logit - maximum, "shifted logit")
                term = finite(np.exp(shifted), "shifted exponential")
                priorSum = denominator
                denominator = finite(priorSum + term, "softmax denominator")
                terms.append(term)
                steps.append(step(f"nll-{sample}-term-{category}", f"Sample {sample}, class {category}: stable normalization", "term=exp(logit-max); denominator=priorSum+term", "Subtract the maximum, then add classes in index order.", {"logit": logit, "max": maximum, "priorSum": priorSum}, {"shifted": shifted, "term": term, "denominator": denominator}))
            logDenominator = finite(np.log(denominator), "log denominator")
            normalizer = finite(maximum + logDenominator, "logsumexp")
            targetLogit = row[int(target)]  # Integer class was validated before indexing.
            value = finite(normalizer - targetLogit, "NLL loss")
            rowProbabilities = [finite(term / denominator, "class probability") for term in terms]
            probabilities.extend(rowProbabilities)
            steps.append(step(f"nll-{sample}", f"Multiclass NLL: sample {sample}", "normalizer=max+log(denominator); sampleLoss=normalizer-targetLogit", "NLL uses logits, not log of stored probabilities.", {"target": target, "max": maximum, "denominator": denominator, "targetLogit": targetLogit}, {"logDenominator": logDenominator, "normalizer": normalizer, "probability0": rowProbabilities[0], "probability1": rowProbabilities[1], "probability2": rowProbabilities[2], "sampleLoss": value}))
        losses.append(value)
    sumLoss = finite(losses[0] + losses[1], "sumLoss")
    meanLoss = finite(sumLoss / np.float64(2), "meanLoss")
    objective = meanLoss if reduction == 0 else sumLoss
    steps.append(step("reduction", "Mean over two samples" if reduction == 0 else "Sum over two samples", "sumLoss=sampleLoss0+sampleLoss1; meanLoss=sumLoss/2", "Reduce across samples only, never divide by the class count.", {"sampleLoss0": losses[0], "sampleLoss1": losses[1], "reduction": reduction}, {"sumLoss": sumLoss, "meanLoss": meanLoss, "objective": objective}))
    tensors = [tensor("scores", [2, 3 if mode == 2 else 1], ["sample", "output_feature" if mode == 0 else "class_score"], [value for row in scoreRows for value in row], "Editable predictions or logits; second multiclass row is reversed."),
               tensor("targets", [2, 1], ["sample", "target"], targets, "Validated task-specific targets."),
               tensor("sample_losses", [2, 1], ["sample", "loss"], losses, "Loss before reduction.")]
    output = result(tensors, steps, {"objective": objective, "sampleLoss0": losses[0], "sampleLoss1": losses[1], "meanLoss": meanLoss, "sumLoss": sumLoss, "mode": mode, "reduction": reduction})
    if mode == 2:
        output["tensors"].append(tensor("probabilities", [2, 3], ["sample", "class"], probabilities, "Stable softmax, used only for interpretation."))
    return output


if __name__ == "__main__":
    run(derive_iv05, DEFAULT_IV05)
