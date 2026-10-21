"""IV-04: two row samples through an explicit 2 -> 2 ReLU -> 1 forward pass."""
import numpy as np
from reference import validate, finite, guarded, tensor, step, result, run

DEFAULT_IV04 = {"x00": 1, "x01": 2, "x10": -1, "x11": 1, "w11": 1, "w12": -1,
                "w21": 0.5, "w22": 1, "b1": 0, "b2": 0.5, "v1": 1, "v2": -2, "c": 0.25}


@guarded
def derive_iv04(state):
    """Trainable parameters are editable, but no training is performed."""
    s = validate(state, DEFAULT_IV04)
    X = np.array([[s["x00"], s["x01"]], [s["x10"], s["x11"]]], dtype=np.float64)
    W1col = np.array([[s["w11"], s["w12"]], [s["w21"], s["w22"]]], dtype=np.float64)
    W1row = W1col.T.copy()
    hiddenBias = np.array([s["b1"], s["b2"]], dtype=np.float64)
    hiddenBiasBatch = np.array([hiddenBias, hiddenBias], dtype=np.float64)
    W2col = np.array([[s["v1"], s["v2"]]], dtype=np.float64)
    W2row = W2col.T.copy()
    outputBiasBatch = np.array([s["c"], s["c"]], dtype=np.float64)
    steps = [
        step("orient", "Declare row samples and transpose weights", "X[s,d]=x_s[d,0]; W1_row[d,h]=W1_col[h,d]", "Convert sample columns to rows; transpose weights.", {key: s[key] for key in ["x00", "x01", "x10", "x11", "w11", "w12", "w21", "w22"]}, {"rowWeight00": s["w11"], "rowWeight01": s["w21"], "rowWeight10": s["w12"], "rowWeight11": s["w22"]}),
        step("broadcast-hidden", "Broadcast hidden biases across samples", "hiddenBiasBatch[s,h]=hiddenBias[h]", "Repeat the two hidden biases across samples.", {"b1": s["b1"], "b2": s["b2"]}, {"bias00": s["b1"], "bias01": s["b2"], "bias10": s["b1"], "bias11": s["b2"]}),
    ]
    Z1 = np.empty((2, 2), dtype=np.float64)
    A1 = np.empty((2, 2), dtype=np.float64)
    for sample in range(2):
        for hidden in range(2):
            total = np.float64(0)
            for feature in range(2):
                inputValue, weight = X[sample, feature], W1row[feature, hidden]
                product = finite(inputValue * weight, "hidden product")
                priorSum = total
                total = finite(priorSum + product, "hidden sum")
                steps.append(step(f"hidden-dot-{sample}-{hidden}-{feature}", f"Hidden dot: sample {sample}, unit {hidden}, feature {feature}", "sum=priorSum+input*weight", "Accumulate features in index order.", {"input": inputValue, "weight": weight, "priorSum": priorSum}, {"product": product, "sum": total}))
            bias = hiddenBiasBatch[sample, hidden]
            z = finite(total + bias, "hidden preactivation")
            activation = finite(np.float64(z if z > 0 else 0), "hidden activation")
            Z1[sample, hidden], A1[sample, hidden] = z, activation
            steps.append(step(f"hidden-relu-{sample}-{hidden}", f"Hidden bias and ReLU: sample {sample}, unit {hidden}", "z=sum+bias; activation=max(0,z)", "Apply ReLU after bias.", {"sum": total, "bias": bias}, {"z": z, "activation": activation}))
    steps.append(step("broadcast-output", "Transpose output weights and broadcast output bias", "W2_row[h,0]=W2_col[0,h]; outputBiasBatch[s,0]=c", "One output reads both hidden features.", {"v1": s["v1"], "v2": s["v2"], "c": s["c"]}, {"outputWeight0": s["v1"], "outputWeight1": s["v2"], "bias0": s["c"], "bias1": s["c"]}))
    predictions = np.empty((2, 1), dtype=np.float64)
    for sample in range(2):
        total = np.float64(0)
        for hidden in range(2):
            activation, weight = A1[sample, hidden], W2row[hidden, 0]
            product = finite(activation * weight, "output product")
            priorSum = total
            total = finite(priorSum + product, "output sum")
            steps.append(step(f"output-dot-{sample}-{hidden}", f"Output dot: sample {sample}, hidden {hidden}", "sum=priorSum+activation*weight", "Linear output, no output activation.", {"activation": activation, "weight": weight, "priorSum": priorSum}, {"product": product, "sum": total}))
        bias = outputBiasBatch[sample]
        prediction = finite(total + bias, "prediction")
        predictions[sample, 0] = prediction
        steps.append(step(f"output-bias-{sample}", f"Output bias: sample {sample}", "prediction=sum+bias", "No parameter update is performed.", {"sum": total, "bias": bias}, {"prediction": prediction}))
    tensors = [tensor("X", [2, 2], ["sample", "input_feature"], X.ravel(), "Authored samples as rows."),
               tensor("W1_col", [2, 2], ["hidden_unit", "input_feature"], W1col.ravel(), "Editable first-layer weights."),
               tensor("W1_row", [2, 2], ["input_feature", "hidden_unit"], W1row.ravel(), "Explicit transpose."),
               tensor("hidden_bias", [2, 1], ["hidden_unit", "column"], hiddenBias, "State b1,b2, both hidden biases."),
               tensor("hidden_bias_batch", [2, 2], ["sample", "hidden_unit"], hiddenBiasBatch.ravel(), "Explicit sample broadcast."),
               tensor("Z1", [2, 2], ["sample", "hidden_unit"], Z1.ravel(), "Preactivations."),
               tensor("A1", [2, 2], ["sample", "hidden_unit"], A1.ravel(), "ReLU activations."),
               tensor("W2_col", [1, 2], ["output_feature", "hidden_unit"], W2col.ravel(), "State v1,v2."),
               tensor("W2_row", [2, 1], ["hidden_unit", "output_feature"], W2row.ravel(), "Explicit transpose."),
               tensor("output_bias", [1, 1], ["output_feature", "column"], [s["c"]], "State c only."),
               tensor("output_bias_batch", [2, 1], ["sample", "output_feature"], outputBiasBatch, "Explicit sample broadcast."),
               tensor("prediction", [2, 1], ["sample", "output_feature"], predictions.ravel(), "Forward only, not fitted.")]
    return result(tensors, steps, {"prediction0": predictions[0, 0], "prediction1": predictions[1, 0], "hidden00": A1[0, 0], "hidden01": A1[0, 1]})


if __name__ == "__main__":
    run(derive_iv04, DEFAULT_IV04)
