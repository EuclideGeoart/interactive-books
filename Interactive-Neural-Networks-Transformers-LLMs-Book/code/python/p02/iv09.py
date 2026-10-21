"""IV09: two hidden ReLU neurons, one loss, explicit outer-product backward pass."""
import numpy as np
from layer_reference import finite, fixed_state, guarded, LayerTrace, tensor, run

DEFAULT_IV09 = {"x0": 2, "x1": -1, "w00": 1, "w01": 0.5, "w10": -0.5, "w11": 1,
                "b0": 0.25, "b1": 2.5, "v0": 0.5, "v1": -1, "c": 0.25, "y": 1}


@guarded
def derive_iv09(state):
    """Use mathematical columns; preserve W[hidden,input] throughout backward."""
    s = fixed_state(state, DEFAULT_IV09)
    trace = LayerTrace(s)
    o, add = trace.outputs, trace.add
    x = np.array([[s["x0"]], [s["x1"]]], dtype=np.float64)
    W = np.array([[s["w00"], s["w01"]], [s["w10"], s["w11"]]], dtype=np.float64)
    b = np.array([[s["b0"]], [s["b1"]]], dtype=np.float64)
    v = np.array([[s["v0"], s["v1"]]], dtype=np.float64)
    z, a, slopes = np.zeros((2, 1)), np.zeros((2, 1)), np.zeros((2, 1))
    for h in range(2):
        # Two explicit dot products, then bias; no change of vector orientation.
        p0 = finite(W[h, 0] * x[0, 0], "hidden product0")
        p1 = finite(W[h, 1] * x[1, 0], "hidden product1")
        dot = finite(p0 + p1, "hidden dot")
        z[h, 0] = finite(dot + b[h, 0], "hidden bias addition")
        add(f"forward_hidden_{h}", "z_h=W[h,0]*x0+W[h,1]*x1+b_h",
            {"w0": W[h, 0], "x0": x[0, 0], "w1": W[h, 1], "x1": x[1, 0], "bias": b[h, 0]},
            {f"z{h}Product0": p0, f"z{h}Product1": p1, f"z{h}Dot": dot, f"z{h}": z[h, 0]})
        a[h, 0] = np.maximum(np.float64(0), z[h, 0])
        # At zero this is a selected backward rule, not a mathematical derivative.
        slopes[h, 0] = 1 if z[h, 0] > 0 else 0
        add(f"relu_{h}", "a_h=max(0,z_h); slope_h=1 if z_h>0 else 0", {"z": z[h, 0]},
            {f"a{h}": a[h, 0], f"slope{h}": slopes[h, 0]})
    p0 = finite(v[0, 0] * a[0, 0], "output product0")
    p1 = finite(v[0, 1] * a[1, 0], "output product1")
    dot = finite(p0 + p1, "output dot")
    add("forward_prediction", "prediction=v*a+c",
        {"v0": s["v0"], "a0": o["a0"], "v1": s["v1"], "a1": o["a1"], "c": s["c"]},
        {"predictionProduct0": p0, "predictionProduct1": p1, "predictionDot": dot,
         "prediction": finite(dot + s["c"], "prediction")})
    error = finite(o["prediction"] - s["y"], "error")
    square = finite(error * error, "errorSquare")
    add("forward_loss", "error=prediction-y; loss=error*error/2", {"prediction": o["prediction"], "y": s["y"]},
        {"error": error, "errorSquare": square, "loss": finite(square / 2, "loss"), "dC": error})
    dV, dA, dZ, dW = np.zeros((1, 2)), np.zeros((2, 1)), np.zeros((2, 1)), np.zeros((2, 2))
    for h in range(2):
        dV[0, h] = finite(error * a[h, 0], "dV")
        dA[h, 0] = finite(error * v[0, h], "dA")
        dZ[h, 0] = finite(dA[h, 0] * slopes[h, 0], "dZ")
        add(f"reverse_hidden_{h}", "dV_h=error*a_h; dA_h=v_h*error; dZ_h=dA_h*slope_h; dB_h=dZ_h",
            {"error": error, "a": a[h, 0], "v": v[0, h], "slope": slopes[h, 0]},
            {f"dV{h}": dV[0, h], f"dA{h}": dA[h, 0], f"dZ{h}": dZ[h, 0], f"dB{h}": dZ[h, 0]})
        for d in range(2):
            # This is the outer product dZ*x.T, with no axis summed out.
            dW[h, d] = finite(dZ[h, 0] * x[d, 0], "dW")
            add(f"outer_{h}{d}", "dW[h,d]=dZ[h]*x[d]", {"dZ": dZ[h, 0], "x": x[d, 0]}, {f"dW{h}{d}": dW[h, d]})
    WT = W.T.copy()  # A real transpose, with input-by-hidden axes.
    dX, J = np.zeros((2, 1)), np.zeros((1, 2))
    contributions = np.zeros((2, 2))
    for d in range(2):
        from0 = finite(WT[d, 0] * dZ[0, 0], "input contribution0")
        from1 = finite(WT[d, 1] * dZ[1, 0], "input contribution1")
        contributions[d] = [from0, from1]
        dX[d, 0] = finite(from0 + from1, "dX")
        add(f"input_{d}", "dX[d]=W[0,d]*dZ0+W[1,d]*dZ1",
            {"w0": W[0, d], "dZ0": dZ[0, 0], "w1": W[1, d], "dZ1": dZ[1, 0]},
            {f"dX{d}From0": from0, f"dX{d}From1": from1, f"dX{d}": dX[d, 0]})
        j0 = finite(finite(v[0, 0] * slopes[0, 0], "v0 slope0") * W[0, d], "Jacobian contribution0")
        j1 = finite(finite(v[0, 1] * slopes[1, 0], "v1 slope1") * W[1, d], "Jacobian contribution1")
        J[0, d] = finite(j0 + j1, "outputJacobian")
        add(f"jacobian_{d}", "J[0,d]=v0*slope0*W[0,d]+v1*slope1*W[1,d]",
            {"v0": s["v0"], "slope0": o["slope0"], "w0": W[0, d], "v1": s["v1"], "slope1": o["slope1"], "w1": W[1, d], "error": error},
            {f"jacobian{d}From0": j0, f"jacobian{d}From1": j1, f"jacobian{d}": J[0, d],
             f"dX{d}ViaJacobian": finite(error * J[0, d], "seeded Jacobian")})
    def col(identifier, values, axis, provenance):
        return tensor(identifier, [2, 1], [axis, "column"], values, provenance)
    tensors = [col("x", x, "input", "Authored input column."),
               tensor("W", [2, 2], ["hidden", "input"], W, "Column-map weights: z=W*x+b."),
               tensor("WTranspose", [2, 2], ["input", "hidden"], WT, "Explicit transpose of W, used for dX."),
               col("b", b, "hidden", "One bias for each hidden neuron; no batch broadcast."),
               col("z", z, "hidden", "Two dot products followed by bias addition."),
               col("a", a, "hidden", "Elementwise ReLU(z)."),
               col("slopes", slopes, "hidden", "Selected ReLU slopes: 1 for positive z, otherwise 0; undefined derivative at zero."),
               tensor("v", [1, 2], ["readout", "hidden"], v, "Readout row: prediction=v*a+c."),
               tensor("dV", [1, 2], ["readout", "hidden"], dV, "error*a transpose; same shape as v."),
               col("dA", dA, "hidden", "v transpose times error."),
               col("dZ", dZ, "hidden", "dA elementwise selected slopes."),
               tensor("dW", [2, 2], ["hidden", "input"], dW, "Outer product dZ*x transpose; same axes as W."),
               col("dB", dZ, "hidden", "Bias derivative equals dZ."),
               tensor("dXContributions", [2, 2], ["input", "hidden"], contributions, "Each input row sums its two hidden-neuron contributions."),
               col("dX", dX, "input", "W transpose times dZ, accumulating hidden axis."),
               tensor("outputJacobian", [1, 2], ["prediction", "input"], J, "v*diag(slopes)*W; selected convention at a kink."),
               tensor("lossSeed", [1, 1], ["seed_row", "prediction"], [error], "Half-square prediction adjoint; no feature divisor.")]
    return trace.result({"loss": o["loss"], "prediction": o["prediction"], "dX0": o["dX0"], "dX1": o["dX1"]}, tensors)


if __name__ == "__main__":
    run(derive_iv09, DEFAULT_IV09)
