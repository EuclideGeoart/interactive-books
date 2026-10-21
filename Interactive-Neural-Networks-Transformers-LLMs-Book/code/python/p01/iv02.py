"""IV-02: explicit transpose, ordered products, and declared bias broadcasting."""
import numpy as np
from reference import NumericalFault, validate, choice, finite, guarded, tensor, step, result, run

DEFAULT_IV02 = {"B": 2, "D": 2, "H": 2, "Win": 2, "biasRows": 2, "x00": 1, "w00": 1, "bias0": 0.5}


@guarded
def derive_iv02(state):
    """Dimensions select leading slices, never silently repair incompatible shapes."""
    dims = ["B", "D", "H", "Win", "biasRows"]
    s = validate(state, DEFAULT_IV02, {key: (1, 2) for key in dims})
    for key in dims:
        choice(s[key], [1, 2], key)
    B, D, H, Win, biasRows = (int(s[key]) for key in dims)
    if D != Win:
        raise NumericalFault("SHAPE_MISMATCH", "D must equal Win.")
    if biasRows != H:
        raise NumericalFault("SHAPE_MISMATCH", "biasRows must equal H.")
    X = np.array([[s["x00"], 2], [3, 4]], dtype=np.float64)[:B, :D]
    Wcol = np.array([[s["w00"], -1], [2, 0.5]], dtype=np.float64)[:H, :Win]
    Wrow = Wcol.T.copy()  # Declared conversion from column-neuron weights.
    b = np.array([s["bias0"], -0.5], dtype=np.float64)[:biasRows]
    biasBatch = np.empty((B, H), dtype=np.float64)
    for sample in range(B):
        for h in range(H):
            biasBatch[sample, h] = b[h]  # Explicit named sample-axis broadcast.
    steps = [
        step("shapes", "Validate matrix dimensions", "X[B,D] * W_row[Win,H], with D=Win and biasRows=H", "Leading slices of authored arrays.", {key: s[key] for key in dims}, {"outputRows": B, "outputColumns": H}),
        step("transpose", "Explicitly transpose column weights", "W_row[d,h]=W_col[h,d]", "Orientation changes, parameter values do not.", {"H": H, "Win": Win}, {f"entry{i}": value for i, value in enumerate(Wrow.ravel())}),
        step("broadcast", "Explicitly broadcast the bias", "bias_batch[sample,h]=b[h,0]", "Copy biases into every sample row.", {f"bias{i}": value for i, value in enumerate(b)}, {f"entry{i}": value for i, value in enumerate(biasBatch.ravel())}),
    ]
    Z = np.empty((B, H), dtype=np.float64)
    for sample in range(B):
        for h in range(H):
            total = np.float64(0)
            for d in range(D):
                inputValue, weight = X[sample, d], Wrow[d, h]
                product = finite(inputValue * weight, "affine product")
                priorSum = total
                total = finite(priorSum + product, "affine partial sum")
                steps.append(step(f"dot-{sample}-{h}-{d}", f"Sample {sample}, output {h}, feature {d}", "sum=priorSum+input*weight", "Feature-index order, before bias.", {"input": inputValue, "weight": weight, "priorSum": priorSum}, {"product": product, "sum": total}))
            bias = biasBatch[sample, h]
            value = finite(total + bias, "biased output")
            Z[sample, h] = value
            steps.append(step(f"bias-{sample}-{h}", f"Add bias: sample {sample}, output {h}", "value=sum+bias_batch[sample,h]", "Add one bias after the dot product.", {"sum": total, "bias": bias}, {"value": value}))
    tensors = [tensor("X", [B, D], ["sample", "input_feature"], X.ravel(), "Leading slice of authored inputs."),
               tensor("W_col", [H, Win], ["output_feature", "input_feature"], Wcol.ravel(), "Authored column weights."),
               tensor("W_row", [Win, H], ["input_feature", "output_feature"], Wrow.ravel(), "Explicit transpose."),
               tensor("b", [biasRows, 1], ["output_feature", "column"], b, "Authored bias column."),
               tensor("bias_batch", [B, H], ["sample", "output_feature"], biasBatch.ravel(), "Explicit sample-axis broadcast."),
               tensor("Z", [B, H], ["sample", "output_feature"], Z.ravel(), "Ordered dot products, then bias.")]
    return result(tensors, steps, {"z00": Z[0, 0], "outputRows": B, "outputColumns": H, "featureCount": D})


if __name__ == "__main__":
    run(derive_iv02, DEFAULT_IV02)
