"""IV-30 — Residual Connections and Gradient Paths.

Prerequisites: IV-29 and IV-09. X[B,T,2] uses feature-last token rows, while
W[InputD,OutputD] has row-weight orientation: F=XW+b. The switch a=residual
selects Skip=aX; Y=Skip+F requires identical dimensions AND named axes.
The actual signed scalar is L=sum(g*Y), not a target loss or a squared error.
Editable g is the fixed upstream derivative of this linear probe.

Hand default: F=(.5,0),(0,-.5),(.5,-.5); Y=(1.5,0),(0,.5),(1.5,.5),
L=1.5+0+0+1+1.5+1=5; dX=(1.5,1) per token;
dW=((2,4),(2,4)), db=(3,6). Without the skip, L=-1 and dX=(.5,-1).
These are manual derivations, not executed outputs. No update or training.
Keep component_reference.py beside this program. Runtime validation is deferred.
"""
from types import MappingProxyType
import numpy as np
from component_reference import (
    RESIDUAL_DEFAULTS, component_state, component_trace, finite, guarded,
    run, same_shape_add, tensor,
)

DEFAULT_IV30 = MappingProxyType(dict(RESIDUAL_DEFAULTS))


@guarded
def derive_iv30(state):
    """Save every branch, residual, probe product and actual gradient contribution."""
    s = component_state(state, 30)
    B, T, residual = s["B"], s["T"], s["residual"]
    shape, axes = [B, T, 2], ["B", "T", "D"]
    trace = component_trace()
    trace.add("setup", "Validate all inputs before selecting active token rows",
              "D=2; F=XW+b; Skip=residual*X; Y=Skip+F; L=sum(g*Y)",
              "Every inactive X/g scalar is validated too. g is a signed upstream derivative, not a target.",
              s, dict(B=B, T=T, D=2, residual=residual))
    X, g = np.empty(shape, dtype=np.float64), np.empty(shape, dtype=np.float64)
    W, bias = np.empty((2, 2), dtype=np.float64), np.empty(2, dtype=np.float64)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                X[b, t, d], g[b, t, d] = s[f"x{b}{t}{d}"], s[f"g{b}{t}{d}"]
    for d in range(2):
        bias[d] = s[f"b{d}"]
        for e in range(2):
            W[d, e] = s[f"w{d}{e}"]
    F, Skip = np.empty(shape, dtype=np.float64), np.empty(shape, dtype=np.float64)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                # This d indexes the OUTPUT feature; W columns produce F_d.
                x0, x1 = float(X[b, t, 0]), float(X[b, t, 1])
                w0, w1, offset = float(W[0, d]), float(W[1, d]), float(bias[d])
                product0 = finite(x0 * w0, "branch product0")
                product1 = finite(x1 * w1, "branch product1")
                summed = finite(product0 + product1, "branch sum")
                branch = finite(summed + offset, "branch")
                F[b, t, d] = branch
                trace.add(f"branch_{b}_{t}_{d}", f"Branch output [{b},{t},{d}]",
                          "product0=x0*w0; product1=x1*w1; sum=product0+product1; branch=sum+bias",
                          "The two products are added before this output feature's bias. Each token uses the same W and b.",
                          dict(b=b, t=t, d=d, x0=x0, x1=x1, w0=w0, w1=w1, bias=offset),
                          dict(product0=product0, product1=product1, sum=summed, branch=branch))
    for b in range(B):
        for t in range(T):
            for d in range(2):
                Skip[b, t, d] = finite(residual * float(X[b, t, d]), "skip")
    f_record = tensor("F", shape, axes, F.reshape(-1).tolist(), "Explicit two-product affine branch XW+b, independently for each token.")
    skip_record = tensor("Skip", shape, axes, Skip.reshape(-1).tolist(), "residual*X: the identity path is present exactly when residual=1.")
    # The actual Y comes from the named-shape helper, never NumPy broadcasting.
    y_record = same_shape_add("Y", skip_record, f_record)
    Y = np.array(y_record["values"], dtype=np.float64).reshape(shape)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                trace.add(f"residual_{b}_{t}_{d}", f"Residual output [{b},{t},{d}]",
                          "skip=residual*x; value=skip+branch",
                          "Both operands have identical dimensions and axis labels; no broadcasting or token mixing.",
                          dict(b=b, t=t, d=d, x=float(X[b, t, d]), branch=float(F[b, t, d]), residual=residual),
                          dict(skip=float(Skip[b, t, d]), value=float(Y[b, t, d])))
    L = 0.0
    for b in range(B):
        for t in range(T):
            for d in range(2):
                upstream, y, previous = float(g[b, t, d]), float(Y[b, t, d]), L
                product = finite(upstream * y, "probe product")
                L = finite(previous + product, "probe running sum")
                trace.add(f"probe_{b}_{t}_{d}", f"Scalar probe contribution [{b},{t},{d}]",
                          "product=g*y; running=previous+product",
                          "Accumulate the actual signed scalar in ascending batch/token/feature order, starting at zero.",
                          dict(b=b, t=t, d=d, g=upstream, y=y, previous=previous), dict(product=product, running=L))
    dXBranch = np.empty(shape, dtype=np.float64)
    dXSkip = np.empty(shape, dtype=np.float64)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                # Here d indexes INPUT: its derivative uses row W[d,:], not a column.
                g0, g1 = float(g[b, t, 0]), float(g[b, t, 1])
                w0, w1, upstream = float(W[d, 0]), float(W[d, 1]), float(g[b, t, d])
                product0 = finite(g0 * w0, "backward product0")
                product1 = finite(g1 * w1, "backward product1")
                branch_gradient = finite(product0 + product1, "branch gradient")
                skip_gradient = finite(residual * upstream, "skip gradient")
                gradient = finite(branch_gradient + skip_gradient, "input gradient")
                dXBranch[b, t, d], dXSkip[b, t, d] = branch_gradient, skip_gradient
                trace.add(f"backward_{b}_{t}_{d}", f"Input gradient [{b},{t},{d}]",
                          "product0=g0*w0; product1=g1*w1; branchGradient=product0+product1; skipGradient=residual*g; gradient=branchGradient+skipGradient",
                          "Chain-rule contributions add. W=-I cancels the identity gradient; W=I doubles it. Stability is not guaranteed.",
                          dict(b=b, t=t, d=d, g0=g0, g1=g1, w0=w0, w1=w1, g=upstream, residual=residual),
                          dict(product0=product0, product1=product1, branchGradient=branch_gradient,
                               skipGradient=skip_gradient, gradient=gradient))
    branch_gradient_record = tensor("dXBranch", shape, axes, dXBranch.reshape(-1).tolist(), "Branch VJP: g0*W[d,0]+g1*W[d,1].")
    skip_gradient_record = tensor("dXSkip", shape, axes, dXSkip.reshape(-1).tolist(), "Identity-path VJP: residual*g_d.")
    gradient_record = same_shape_add("dX", branch_gradient_record, skip_gradient_record)
    dX = np.array(gradient_record["values"], dtype=np.float64).reshape(shape)
    dW, db = np.empty((2, 2), dtype=np.float64), np.empty(2, dtype=np.float64)
    for d in range(2):
        for e in range(2):
            running = 0.0
            for b in range(B):
                for t in range(T):
                    x, upstream, previous = float(X[b, t, d]), float(g[b, t, e]), running
                    product = finite(x * upstream, "weight gradient product")
                    running = finite(previous + product, "weight gradient running sum")
                    trace.add(f"weight_grad_{b}_{t}_{d}_{e}", f"Shared weight gradient W[{d},{e}], token {b},{t}",
                              "product=x*g; running=previous+product",
                              "All tokens/batches reuse this parameter; accumulate its actual contributions in ascending b,t order.",
                              dict(b=b, t=t, d=d, e=e, x=x, g=upstream, previous=previous),
                              dict(product=product, running=running))
            dW[d, e] = running
    for e in range(2):
        running = 0.0
        for b in range(B):
            for t in range(T):
                upstream, previous = float(g[b, t, e]), running
                running = finite(previous + upstream, "bias gradient running sum")
                trace.add(f"bias_grad_{b}_{t}_{e}", f"Shared bias gradient b[{e}], token {b},{t}",
                          "running=previous+g",
                          "Bias has derivative one at each use, so add the same-output upstream derivatives.",
                          dict(b=b, t=t, e=e, g=upstream, previous=previous), dict(running=running))
        db[e] = running
    summary = dict(L=L, B=B, T=T, residual=residual)
    for prefix, values in (("y", Y), ("dx", dX)):
        for b in range(B):
            for t in range(T):
                for d in range(2):
                    summary[f"{prefix}{b}{t}{d}"] = float(values[b, t, d])
    for d in range(2):
        for e in range(2):
            summary[f"gw{d}{e}"] = float(dW[d, e])
    for e in range(2):
        summary[f"gb{e}"] = float(db[e])
    tensors = [
        tensor("X", shape, axes, X.reshape(-1).tolist(), "Active feature-last token inputs."),
        tensor("W", [2, 2], ["InputD", "OutputD"], W.reshape(-1).tolist(), "Shared row weights: input feature d, output feature e."),
        tensor("b", [2], ["OutputD"], bias.tolist(), "Shared branch output bias."),
        tensor("g", shape, axes, g.reshape(-1).tolist(), "Fixed editable upstream derivative for L=sum(g*Y)."),
        f_record, skip_record, y_record,
        branch_gradient_record, skip_gradient_record, gradient_record,
        tensor("dW", [2, 2], ["InputD", "OutputD"], dW.reshape(-1).tolist(), "Shared parameter gradients accumulated in b,t order."),
        tensor("db", [2], ["OutputD"], db.tolist(), "Shared bias gradients accumulated in b,t order."),
    ]
    return trace.result(summary, tensors)


if __name__ == "__main__":
    run(derive_iv30, DEFAULT_IV30)
