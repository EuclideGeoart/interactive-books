"""IV15: actual distinct-weight scalar chain, explicit reverse pass and first steps.

NumPy binary64 storage; no training loop, numerical differences or autodiff.
"""
import numpy as np
from layer_reference import NumericalFault, finite, fixed_state, guarded, LayerTrace, tensor, run

DEFAULT_IV15 = {"x": 1, "y": 0, "depth": 3, "alpha": 0.5, "probeIndex": 0, "probeDelta": 0,
                "activation": 0, "lambda": 0.25, "eta": 0.125, "epsilon": 0.125}
BOUNDS = {"x": (-10, 10), "y": (-10, 10), "depth": (1, 8), "alpha": (-4, 4),
          "probeIndex": (0, 7), "probeDelta": (-4, 4), "activation": (0, 2),
          "lambda": (0, 2), "eta": (0, 1), "epsilon": (1e-8, 1)}


@guarded
def derive_iv15(state):
    """Every edit starts independent parameters and zero optimizer moments anew."""
    s = fixed_state(state, DEFAULT_IV15)
    for key, (low, high) in BOUNDS.items():
        if not low <= s[key] <= high:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between {low} and {high}.")
    for key in ("depth", "probeIndex", "activation"):
        if s[key] != np.floor(s[key]):
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer choice.")
    depth, probe = int(s["depth"]), int(s["probeIndex"])
    if probe >= depth:
        raise NumericalFault("INVALID_INPUT", "probeIndex must be smaller than depth; it is never clamped.")
    trace = LayerTrace(s)
    o, add = trace.outputs, trace.add
    weights = np.array([finite(s["alpha"] + (s["probeDelta"] if l == probe else 0), f"w{l}")
                        for l in range(depth)], dtype=np.float64)
    add("initialize", "w_l=alpha+(l==probeIndex ? probeDelta : 0); h0=x",
        {"alpha": s["alpha"], "probeIndex": probe, "probeDelta": s["probeDelta"], "x": s["x"]},
        {"h0": s["x"], **{f"w{l}": weights[l] for l in range(depth)}})

    def forward(vector, prefix):
        # h[0] is the input; parameter/row index l produces h[l+1].
        h, z, slopes = np.zeros(depth + 1), np.zeros(depth), np.zeros(depth)
        h[0] = s["x"]
        for l in range(depth):
            z[l] = finite(vector[l] * h[l], f"{prefix}z{l}")
            if s["activation"] == 0:
                h[l + 1], slopes[l] = z[l], 1
            elif s["activation"] == 1:
                h[l + 1], slopes[l] = max(0, z[l]), 1 if z[l] > 0 else 0
            else:
                h[l + 1] = finite(np.tanh(z[l]), "tanh activation")
                square = finite(h[l + 1] * h[l + 1], "tanh activation squared")
                slopes[l] = finite(1 - square, "stored binary64 tanh slope")
            finite(h[l + 1], "activation")
            finite(slopes[l], "activation slope")
            add(f"{prefix}forward_{l}", "z_l=w_l*h_previous; h_l=activation(z_l); slope=local selected slope",
                {"weight": vector[l], "previousH": h[l], "activation": s["activation"]},
                {f"{prefix}z{l}": z[l], f"{prefix}h{l + 1}": h[l + 1], f"{prefix}slope{l}": slopes[l]})
        prediction = h[depth]
        error = finite(prediction - s["y"], f"{prefix}error")
        square = finite(error * error, "error square")
        loss = finite(square / 2, "data loss")
        add(f"{prefix}loss", "error=prediction-y; dataLoss=error*error/2", {"prediction": prediction, "y": s["y"]},
            {f"{prefix}prediction": prediction, f"{prefix}error": error, f"{prefix}DataLoss": loss})
        return h, z, slopes, prediction, error, loss

    h, z, slopes, prediction, error, data_loss = forward(weights, "")
    dH, dZ, dW = np.zeros(depth + 1), np.zeros(depth), np.zeros(depth)
    dH[depth] = error  # Loss seed: d(e²/2)/dp = e.
    for l in range(depth - 1, -1, -1):
        # Never divide by w. A zero weight still has a valid local partial.
        dZ[l] = finite(dH[l + 1] * slopes[l], "preactivation adjoint")
        dW[l] = finite(dZ[l] * h[l], "distinct weight gradient")
        dH[l] = finite(dZ[l] * weights[l], "previous activation adjoint")
        add(f"reverse_{l}", "dZ_l=dH_l*slope_l; dW_l=dZ_l*h_previous; dH_previous=dZ_l*w_l",
            {"upstream": dH[l + 1], "slope": slopes[l], "previousH": h[l], "weight": weights[l]},
            {f"dH{l + 1}": dH[l + 1], f"dZ{l}": dZ[l], f"dW{l}": dW[l], f"dH{l}": dH[l]})
    weight_squares = data_squares = total_squares = np.float64(0)
    total, sgd_coupled, sgd_decoupled = np.zeros(depth), np.zeros(depth), np.zeros(depth)
    adam_coupled, adam_w = np.zeros(depth), np.zeros(depth)
    for l in range(depth):
        weight_squares = finite(weight_squares + finite(weights[l] * weights[l], "weight square"), "sum weight squares")
        data_squares = finite(data_squares + finite(dW[l] * dW[l], "data gradient square"), "sum data gradient squares")
        penalty_gradient = finite(s["lambda"] * weights[l], "L2 gradient")
        total[l] = finite(dW[l] + penalty_gradient, "total gradient")
        total_squares = finite(total_squares + finite(total[l] * total[l], "total gradient square"), "sum total gradient squares")
        sgd_delta = finite(s["eta"] * total[l], "SGD coupled delta")
        shrink_factor = finite(1 - finite(s["eta"] * s["lambda"], "eta lambda"), "shrink factor")
        shrunk = finite(shrink_factor * weights[l], "decoupled shrunk weight")
        data_delta = finite(s["eta"] * dW[l], "SGD data delta")
        sgd_coupled[l] = finite(weights[l] - sgd_delta, "SGD coupled parameter")
        sgd_decoupled[l] = finite(shrunk - data_delta, "SGD decoupled parameter")

        def first_adam(g, prefix):
            # Fixed beta1=beta2=.5, t=1, old m=v=0. Preserve IV13 order.
            square = finite(g * g, "gradient square")
            m, v = finite(0.5 * g, "first moment"), finite(0.5 * square, "second moment")
            m_hat, v_hat = finite(m / 0.5, "corrected first moment"), finite(v / 0.5, "corrected second moment")
            root = finite(np.sqrt(v_hat), "sqrt corrected second moment")
            denominator = finite(root + s["epsilon"], "root plus epsilon")
            numerator = finite(s["eta"] * m_hat, "eta times corrected first moment")
            delta = finite(numerator / denominator, "first Adam delta")
            fields = {"square": square, "m": m, "v": v, "mHat": m_hat, "vHat": v_hat,
                      "root": root, "denominator": denominator, "numerator": numerator, "delta": delta}
            records = {f"{prefix}{key[0].upper()}{key[1:]}{l}": value for key, value in fields.items()}
            return delta, records

        coupled_delta, coupled_records = first_adam(total[l], "coupled")
        adaptive_delta, data_records = first_adam(dW[l], "data")
        decay_delta = finite(s["eta"] * penalty_gradient, "AdamW decay delta")
        adam_coupled[l] = finite(weights[l] - coupled_delta, "first Adam coupled parameter")
        adam_w[l] = finite(finite(weights[l] - adaptive_delta, "AdamW after data move") - decay_delta, "first AdamW parameter")
        add(f"penalty_update_{l}", "q=g+lambda*w; SGD=w-eta*q; firstAdam uses explicit moments; AdamW=w-dataDelta-eta*lambda*w",
            {"weight": weights[l], "dataGradient": dW[l], "lambda": s["lambda"], "eta": s["eta"], "epsilon": s["epsilon"]},
            {f"totalGradient{l}": total[l], f"penaltyGradient{l}": penalty_gradient,
             **coupled_records, **data_records,
             f"sgdCoupled{l}": sgd_coupled[l], f"sgdDecoupled{l}": sgd_decoupled[l],
             f"adamCoupled{l}": adam_coupled[l], f"adamW{l}": adam_w[l]})
    penalty = finite(finite(s["lambda"] / 2, "lambda half") * weight_squares, "L2 penalty")
    objective = finite(data_loss + penalty, "total objective")
    data_norm = finite(np.sqrt(data_squares), "data gradient norm")
    total_norm = finite(np.sqrt(total_squares), "total gradient norm")
    add("norms", "penalty=(lambda/2)*sum(w_l²); objective=dataLoss+penalty; norm(g)=sqrt(sum(g_l²))",
        {"lambda": s["lambda"], "weightSquares": weight_squares, "dataSquares": data_squares, "totalSquares": total_squares, "dataLoss": data_loss},
        {"penalty": penalty, "objective": objective, "dataGradientNorm": data_norm, "totalGradientNorm": total_norm, "inputGradient": dH[0]})
    # Each displayed subsequent loss is a new full-vector forward pass.
    after_sgd = forward(sgd_coupled, "sgd")[-1]
    after_adam = forward(adam_coupled, "adamCoupled")[-1]
    after_adam_w = forward(adam_w, "adamW")[-1]
    items = [("weights", weights, "layer", "Independent scalar parameters."),
             ("activations", h, "input_then_layer", "Input h0 then actual layer activations."),
             ("preactivations", z, "layer", "Actual forward products."),
             ("slopes", slopes, "layer", "ReLU-zero=0; tanh slope is stored binary64 1-h²."),
             ("dataGradients", dW, "layer", "Independent data-loss partial derivatives."),
             ("totalGradients", total, "layer", "Data gradient plus lambda*w."),
             ("activationAdjoints", dH, "input_then_layer", "Data adjoints h0 through h_depth."),
             ("preactivationAdjoints", dZ, "layer", "Data adjoints after local slopes."),
             ("sgdCoupled", sgd_coupled, "layer", "One simultaneous coupled SGD step."),
             ("sgdDecoupled", sgd_decoupled, "layer", "One simultaneous decoupled SGD step."),
             ("adamCoupled", adam_coupled, "layer", "FIRST coupled Adam step from zero moments."),
             ("adamW", adam_w, "layer", "FIRST AdamW step from zero moments; old-weight decay.")]
    tensors = [tensor(name, [len(values)], [axis], values, provenance) for name, values, axis, provenance in items]
    return trace.result({"prediction": prediction, "dataLoss": data_loss, "penalty": penalty, "objective": objective,
                         **o, "error": error, "dataGradientNorm": data_norm, "totalGradientNorm": total_norm,
                         "inputGradient": dH[0], "sgdDataLoss": after_sgd,
                         "adamCoupledDataLoss": after_adam, "adamWDataLoss": after_adam_w}, tensors)


if __name__ == "__main__":
    run(derive_iv15, DEFAULT_IV15)
