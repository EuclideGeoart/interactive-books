"""IV10: an affine two-output map, explicit row batches, VJP, JVP and reductions."""
import numpy as np
from layer_reference import NumericalFault, finite, fixed_state, guarded, LayerTrace, tensor, run

DEFAULT_IV10 = {"x00": 1, "x01": 2, "x10": -1, "x11": 1, "w00": 1, "w01": 2,
                "w10": -1, "w11": 0.5, "b0": 0.5, "b1": -0.25, "y00": 0,
                "y01": 1, "y10": 1, "y11": -1, "reduction": 1,
                "g0": 1, "g1": 2, "v0": 0.5, "v1": -1}


@guarded
def derive_iv10(state):
    """Keep sample/output/input axes explicit; reduce the objective exactly once."""
    s = fixed_state(state, DEFAULT_IV10)
    if s["reduction"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "reduction must be 0 (sum) or 1 (sample mean).")
    trace = LayerTrace(s)
    o, add = trace.outputs, trace.add
    X = np.array([[s["x00"], s["x01"]], [s["x10"], s["x11"]]], dtype=np.float64)
    W = np.array([[s["w00"], s["w01"]], [s["w10"], s["w11"]]], dtype=np.float64)
    Y = np.array([[s["y00"], s["y01"]], [s["y10"], s["y11"]]], dtype=np.float64)
    b = np.array([[s["b0"]], [s["b1"]]], dtype=np.float64)
    W_row = W.T.copy()
    add("transpose_weights", "W_row[d,o]=W[o,d]",
        {"w00": s["w00"], "w01": s["w01"], "w10": s["w10"], "w11": s["w11"]},
        {"wRow00": W_row[0, 0], "wRow01": W_row[0, 1], "wRow10": W_row[1, 0], "wRow11": W_row[1, 1]})
    # Materialize the named broadcast, rather than relying on NumPy alignment.
    broadcast = np.array([[b[0, 0], b[1, 0]], [b[0, 0], b[1, 0]]], dtype=np.float64)
    add("broadcast_bias", "broadcastBias[s,o]=b[o] for s=0,1", {"b0": s["b0"], "b1": s["b1"]},
        {"broadcastBias00": broadcast[0, 0], "broadcastBias01": broadcast[0, 1],
         "broadcastBias10": broadcast[1, 0], "broadcastBias11": broadcast[1, 1]})
    P, E, losses = np.zeros((2, 2)), np.zeros((2, 2)), np.zeros((2, 1))
    sample_dW = np.zeros((2, 2, 2))  # [sample, output, input], before reduction.
    for sample in range(2):
        for out in range(2):
            # Explicit contraction order matches the TS trace, without BLAS reordering.
            p0 = finite(X[sample, 0] * W_row[0, out], "batch dot product0")
            p1 = finite(X[sample, 1] * W_row[1, out], "batch dot product1")
            dot = finite(p0 + p1, "batch dot")
            P[sample, out] = finite(dot + broadcast[sample, out], "batch prediction")
            E[sample, out] = finite(P[sample, out] - Y[sample, out], "batch error")
            add(f"forward_{sample}{out}", "P[s,o]=X[s,0]*W_row[0,o]+X[s,1]*W_row[1,o]+broadcastBias[s,o]; E=P-Y",
                {"x0": X[sample, 0], "w0": W_row[0, out], "x1": X[sample, 1], "w1": W_row[1, out], "bias": broadcast[sample, out], "y": Y[sample, out]},
                {f"p{sample}{out}Product0": p0, f"p{sample}{out}Product1": p1,
                 f"p{sample}{out}Dot": dot, f"p{sample}{out}": P[sample, out], f"e{sample}{out}": E[sample, out]})
        sq0 = finite(E[sample, 0] * E[sample, 0], "output error square0")
        sq1 = finite(E[sample, 1] * E[sample, 1], "output error square1")
        losses[sample, 0] = finite(finite(sq0 + sq1, "sample squared-error sum") / 2, "sample loss")
        add(f"sample_loss_{sample}", "sampleLoss[s]=(E[s,0]^2+E[s,1]^2)/2",
            {"e0": E[sample, 0], "e1": E[sample, 1]},
            {f"errorSquare{sample}0": sq0, f"errorSquare{sample}1": sq1, f"sampleLoss{sample}": losses[sample, 0]})
        for out in range(2):
            for d in range(2):
                sample_dW[sample, out, d] = finite(E[sample, out] * X[sample, d], "sampleDW")
                add(f"sample_outer_{sample}{out}{d}", "sampleDW[s,o,d]=E[s,o]*X[s,d]",
                    {"error": E[sample, out], "x": X[sample, d]},
                    {f"sampleDW{sample}{out}{d}": sample_dW[sample, out, d]})
    factor = np.float64(1 if s["reduction"] == 0 else 0.5)
    loss_sum = finite(losses[0, 0] + losses[1, 0], "lossSum")
    add("reduce_loss", "loss=reductionFactor*(sampleLoss0+sampleLoss1)",
        {"sampleLoss0": losses[0, 0], "sampleLoss1": losses[1, 0], "reduction": s["reduction"]},
        {"reductionFactor": factor, "lossSum": loss_sum, "loss": finite(factor * loss_sum, "loss")})
    sum_dW, dW, dB = np.zeros((2, 2)), np.zeros((2, 2)), np.zeros((2, 1))
    for out in range(2):
        for d in range(2):
            sum_dW[out, d] = finite(sample_dW[0, out, d] + sample_dW[1, out, d], "sumDW")
            dW[out, d] = finite(factor * sum_dW[out, d], "dW")
            add(f"reduce_weight_{out}{d}", "sumDW[o,d]=sampleDW[0,o,d]+sampleDW[1,o,d]; dW=reductionFactor*sumDW",
                {"sample0": sample_dW[0, out, d], "sample1": sample_dW[1, out, d], "reductionFactor": factor},
                {f"sumDW{out}{d}": sum_dW[out, d], f"dW{out}{d}": dW[out, d]})
        bias_sum = finite(E[0, out] + E[1, out], "sumDB")
        dB[out, 0] = finite(factor * bias_sum, "dB")
        add(f"reduce_bias_{out}", "sumDB[o]=E[0,o]+E[1,o]; dB=reductionFactor*sumDB",
            {"sample0": E[0, out], "sample1": E[1, out], "reductionFactor": factor},
            {f"sumDB{out}": bias_sum, f"dB{out}": dB[out, 0]})
    sum_dX, dX = np.zeros((2, 2)), np.zeros((2, 2))
    for sample in range(2):
        for d in range(2):
            from0 = finite(E[sample, 0] * W[0, d], "input output0 path")
            from1 = finite(E[sample, 1] * W[1, d], "input output1 path")
            sum_dX[sample, d] = finite(from0 + from1, "sumDX")
            dX[sample, d] = finite(factor * sum_dX[sample, d], "dX")
            add(f"input_{sample}{d}", "sumDX[s,d]=E[s,0]*W[0,d]+E[s,1]*W[1,d]; dX=reductionFactor*sumDX",
                {"e0": E[sample, 0], "w0": W[0, d], "e1": E[sample, 1], "w1": W[1, d], "reductionFactor": factor},
                {f"dX{sample}{d}From0": from0, f"dX{sample}{d}From1": from1,
                 f"sumDX{sample}{d}": sum_dX[sample, d], f"dX{sample}{d}": dX[sample, d]})
    J = W.copy()  # Affine Jacobian: output-by-input, independent of X and b.
    g = np.array([[s["g0"], s["g1"]]], dtype=np.float64)
    direction = np.array([[s["v0"]], [s["v1"]]], dtype=np.float64)
    vjp, jvp = np.zeros((1, 2)), np.zeros((2, 1))
    for d in range(2):
        from0 = finite(g[0, 0] * J[0, d], "VJP product0")
        from1 = finite(g[0, 1] * J[1, d], "VJP product1")
        vjp[0, d] = finite(from0 + from1, "VJP")
        add(f"vjp_{d}", "vjp[d]=g0*J[0,d]+g1*J[1,d]; J=W",
            {"g0": s["g0"], "j0": J[0, d], "g1": s["g1"], "j1": J[1, d]},
            {f"vjp{d}From0": from0, f"vjp{d}From1": from1, f"vjp{d}": vjp[0, d]})
    for out in range(2):
        from0 = finite(J[out, 0] * direction[0, 0], "JVP product0")
        from1 = finite(J[out, 1] * direction[1, 0], "JVP product1")
        jvp[out, 0] = finite(from0 + from1, "JVP")
        add(f"jvp_{out}", "jvp[o]=J[o,0]*v0+J[o,1]*v1; J=W",
            {"j0": J[out, 0], "v0": s["v0"], "j1": J[out, 1], "v1": s["v1"]},
            {f"jvp{out}From0": from0, f"jvp{out}From1": from1, f"jvp{out}": jvp[out, 0]})
    def batch(identifier, values, provenance):
        return tensor(identifier, [2, 2], ["sample", "output"], values, provenance)
    def weight(identifier, values, provenance):
        return tensor(identifier, [2, 2], ["output", "input"], values, provenance)
    tensors = [tensor("X", [2, 2], ["sample", "input"], X, "Explicit conversion to two input rows."),
               weight("W", W, "Mathematical column-map weights."),
               tensor("WRow", [2, 2], ["input", "output"], W_row, "Explicit W transpose for row-batch prediction."),
               tensor("b", [2, 1], ["output", "column"], b, "Bias column before named broadcast."),
               batch("broadcastBias", broadcast, "Explicit replication of bias across samples."),
               batch("Y", Y, "Two output targets per sample; no feature mean."),
               batch("P", P, "X*WRow+broadcastBias."), batch("E", E, "P-Y; raw loss seeds before sample reduction."),
               tensor("sampleLosses", [2, 1], ["sample", "column"], losses, "Half the sum over each sample output axis."),
               tensor("perSampleDW", [2, 2, 2], ["sample", "output", "input"], sample_dW, "Unreduced E[s,o]*X[s,d], independent of reduction mode."),
               batch("perSampleDB", E, "Raw bias gradients before shared-parameter reduction."),
               weight("sumDW", sum_dW, "Sum perSampleDW across sample axis."),
               weight("dW", dW, "reductionFactor*sumDW; same orientation as W."),
               tensor("dB", [2, 1], ["output", "column"], dB, "Sum sample contributions, then multiply reductionFactor once."),
               tensor("sumDX", [2, 2], ["sample", "input"], sum_dX, "E*W; unreduced sum-loss input gradients."),
               tensor("dX", [2, 2], ["sample", "input"], dX, "reductionFactor*(E*W), without summing separate input rows."),
               weight("J", J, "Affine forward Jacobian J[o,d]=W[o,d]."),
               tensor("g", [1, 2], ["seed_row", "output"], g, "Illustrative output row seed; independent of batch errors."),
               tensor("vjp", [1, 2], ["seed_row", "input"], vjp, "g*J; reverse row VJP."),
               tensor("vjpColumn", [2, 1], ["input", "column"], vjp.T.copy(), "Explicit transpose of the VJP row: J transpose*g transpose."),
               tensor("v", [2, 1], ["input", "column"], direction, "Illustrative input direction column."),
               tensor("jvp", [2, 1], ["output", "column"], jvp, "J*v; forward directional output change.")]
    return trace.result({"loss": o["loss"], "reductionFactor": factor, "vjp0": o["vjp0"], "jvp0": o["jvp0"]}, tensors)


if __name__ == "__main__":
    run(derive_iv10, DEFAULT_IV10)
