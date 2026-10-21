"""IV-31 — Layer Normalization and RMS Normalization.

Prerequisites: IV-30 and VIII.3. Normalize only the two features of EACH token,
independently across batch/time. LayerNorm subtracts mean, uses population
variance, divides by sqrt(variance+epsilon), multiplies gamma, then adds beta.
Scale-only RMSNorm uses sqrt(meanSquare+epsilon), original features and gamma;
it deliberately has neither mean subtraction nor beta addition.

Hand default epsilon=3: means=(2,2,0), variances=(1,0,1), LN denominators
(2,sqrt(3),2), LN rows=(.5,-.5),(0,0),(-.5,.5). RMS mean squares=(5,4,1),
denominators=(sqrt(8),sqrt(7),2), rows=(3/sqrt(8),1/sqrt(8)),
(2/sqrt(7),2/sqrt(7)),(-.5,.5). These are hand identities, not executed values.
Epsilon=3 is a teaching choice, not a production recommendation. Keep
component_reference.py beside this program. Runtime validation is deferred.
"""
from types import MappingProxyType
import numpy as np
from component_reference import NORM_DEFAULTS, component_state, component_trace, feature_norm, guarded, run, tensor

DEFAULT_IV31 = MappingProxyType(dict(NORM_DEFAULTS))


@guarded
def derive_iv31(state):
    """Save all LayerNorm rows, then all RMSNorm rows, with every scalar statistic."""
    s = component_state(state, 31)
    B, T, epsilon = s["B"], s["T"], s["epsilon"]
    shape, axes = [B, T, 2], ["B", "T", "D"]
    statistic_shape, statistic_axes = [B, T, 1], ["B", "T", "Statistic"]
    trace = component_trace()
    trace.add("setup", "Validate every scalar before selecting active rows",
              "D=2; normalize each X[b,t,:] independently; epsilon>0",
              "All inactive X slots are validated. Both variants always compute; beta affects LayerNorm only.",
              s, dict(B=B, T=T, D=2, epsilon=epsilon))
    X = np.empty(shape, dtype=np.float64)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                X[b, t, d] = s[f"x{b}{t}{d}"]
    gamma = np.array([s["gamma0"], s["gamma1"]], dtype=np.float64)
    beta = np.array([s["beta0"], s["beta1"]], dtype=np.float64)
    mean, variance = np.empty(statistic_shape, dtype=np.float64), np.empty(statistic_shape, dtype=np.float64)
    ln_denominator = np.empty(statistic_shape, dtype=np.float64)
    centered, ln_normalized, LN = (np.empty(shape, dtype=np.float64) for _ in range(3))
    mean_square, rms_denominator = np.empty(statistic_shape, dtype=np.float64), np.empty(statistic_shape, dtype=np.float64)
    rms_normalized, RMS = np.empty(shape, dtype=np.float64), np.empty(shape, dtype=np.float64)
    # All LayerNorm trace records precede all RMSNorm records, rather than interleaving variants.
    for b in range(B):
        for t in range(T):
            row = feature_norm("layer", f"ln_{b}_{t}", X[b, t].tolist(), gamma.tolist(), beta.tolist(), epsilon, trace)
            statistics = row["statistics"]
            mean[b, t, 0], variance[b, t, 0] = statistics["mean"], statistics["variance"]
            ln_denominator[b, t, 0] = statistics["denominator"]
            for d in range(2):
                centered[b, t, d] = statistics[f"centered{d}"]
                ln_normalized[b, t, d] = row["normalized"][d]
                LN[b, t, d] = row["values"][d]
    for b in range(B):
        for t in range(T):
            row = feature_norm("rms", f"rms_{b}_{t}", X[b, t].tolist(), gamma.tolist(), beta.tolist(), epsilon, trace)
            statistics = row["statistics"]
            mean_square[b, t, 0], rms_denominator[b, t, 0] = statistics["meanSquare"], statistics["denominator"]
            for d in range(2):
                rms_normalized[b, t, d] = row["normalized"][d]
                RMS[b, t, d] = row["values"][d]
    summary = dict(B=B, T=T, epsilon=epsilon)
    for prefix, values in (("ln", LN), ("rms", RMS)):
        for b in range(B):
            for t in range(T):
                for d in range(2):
                    summary[f"{prefix}{b}{t}{d}"] = float(values[b, t, d])
    for b in range(B):
        for t in range(T):
            summary[f"mu{b}{t}"] = float(mean[b, t, 0])
            summary[f"var{b}{t}"] = float(variance[b, t, 0])
            summary[f"ms{b}{t}"] = float(mean_square[b, t, 0])
    # Keep scalar statistics [B,T,1], with their explicit Statistic axis; no rank-zero placeholder.
    tensors = [
        tensor("X", shape, axes, X.reshape(-1).tolist(), "Active token vectors, with two features per token."),
        tensor("gamma", [2], ["D"], gamma.tolist(), "Per-feature scale shared by both normalization variants."),
        tensor("beta", [2], ["D"], beta.tolist(), "Per-feature LayerNorm offset; validated but unused by scale-only RMSNorm."),
        tensor("mean", statistic_shape, statistic_axes, mean.reshape(-1).tolist(), "Feature sum divided by 2, separately per token."),
        tensor("variance", statistic_shape, statistic_axes, variance.reshape(-1).tolist(), "Population variance: centered squares summed then divided by 2."),
        tensor("lnDenominator", statistic_shape, statistic_axes, ln_denominator.reshape(-1).tolist(), "sqrt(variance+epsilon), with epsilon inside the root."),
        tensor("centered", shape, axes, centered.reshape(-1).tolist(), "Original feature minus its token's own feature mean."),
        tensor("LNNormalized", shape, axes, ln_normalized.reshape(-1).tolist(), "Centered feature divided by saved LayerNorm denominator."),
        tensor("LN", shape, axes, LN.reshape(-1).tolist(), "LayerNorm normalized feature times gamma, then plus beta."),
        tensor("meanSquare", statistic_shape, statistic_axes, mean_square.reshape(-1).tolist(), "Original feature squares summed then divided by 2, without centering."),
        tensor("rmsDenominator", statistic_shape, statistic_axes, rms_denominator.reshape(-1).tolist(), "sqrt(meanSquare+epsilon), with epsilon inside the root."),
        tensor("RMSNormalized", shape, axes, rms_normalized.reshape(-1).tolist(), "Original feature divided by saved RMS denominator."),
        tensor("RMS", shape, axes, RMS.reshape(-1).tolist(), "Scale-only RMSNorm: normalized feature times gamma; beta is not added."),
    ]
    return trace.result(summary, tensors)


if __name__ == "__main__":
    run(derive_iv31, DEFAULT_IV31)
