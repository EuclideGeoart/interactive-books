"""IV18: a tiny real lookup-plus-binary-classifier, with simultaneous SGD."""
import math
import numpy as np
from embedding_reference import EMBEDDING_DEFAULTS, Trace, embedding_rows, finite, fixed_state, guarded, run, sigmoid, tensor

DEFAULT_IV18 = {**EMBEDDING_DEFAULTS, "T": 3, "i0": 2, "i1": 0, "i2": 2,
                "y0": 1, "y1": 0, "y2": 1, "u0": 1, "u1": 0, "b": -1, "eta": 0.25, "steps": 1}


@guarded
def derive_iv18(state):
    """Mean position BCE; gather forward, scatter-ADD backward, update all at once."""
    bounds = {key: (-4, 4) for key in (*EMBEDDING_DEFAULTS, "u0", "u1", "b")}
    for t in range(3):
        bounds[f"i{t}"], bounds[f"y{t}"] = (0, 2), (0, 1)
    bounds.update(T=(1, 3), eta=(0, 1), steps=(1, 3))
    s = fixed_state(state, DEFAULT_IV18, bounds, ("T", "steps", "i0", "i1", "i2", "y0", "y1", "y2"))
    ids, targets = [s[f"i{t}"] for t in range(s["T"])], [s[f"y{t}"] for t in range(s["T"])]
    E, U, bias = embedding_rows(s), np.array([s["u0"], s["u1"]], dtype=np.float64), s["b"]
    initialE, trace = E.copy(), Trace()
    tensors = [tensor("initialE", [3, 2], ["Vocab", "D"], E, "Starting embedding parameters."),
               tensor("initialU", [1, 2], ["Output", "D"], U, "Starting output row u; z=h*u^T+b."),
               tensor("ids", [1, s["T"]], ["B", "T"], ids, "Discrete routing choices.", "int32"),
               tensor("targets", [1, s["T"]], ["B", "T"], targets, "Active binary targets.")]

    def forward(e, u, b, prefix):
        X, z, p, losses, total = [], [], [], [], 0.0
        for t, identifier in enumerate(ids):
            h0, h1 = float(e[2 * identifier]), float(e[2 * identifier + 1])
            X.extend([h0, h1])
            term0, term1 = finite(u[0] * h0, "u0*h0"), finite(u[1] * h1, "u1*h1")
            logit = finite(finite(term0 + term1, "readout sum") + b, "logit")
            probability = finite(sigmoid(logit), "probability")
            # This remains a logit loss even when probability rounds to 0 or 1.
            positive, target_term = max(logit, 0), finite(logit * targets[t], "z*y")
            tail = finite(math.exp(-abs(logit)), "exp tail")
            log_tail = finite(math.log1p(tail), "log1p tail")
            loss = finite(finite(positive - target_term, "BCE linear term") + log_tail, "BCE from logit")
            total = finite(total + loss, "loss sum")
            z.append(logit); p.append(probability); losses.append(loss)
            trace.add(f"{prefix}_position_{t}", f"{prefix}: forward position {t}",
                      "h=E[id]; z=u0*h0+u1*h1+b; p=sigmoid(z); BCE=max(z,0)-z*y+log1p(exp(-abs(z)))",
                      "Use one full current parameter snapshot; evaluate loss from logits.",
                      dict(t=t, ID=identifier, h0=h0, h1=h1, u0=u[0], u1=u[1], b=b, y=targets[t]),
                      {f"{prefix}_z{t}": logit, f"{prefix}_p{t}": probability, f"{prefix}_BCE{t}": loss})
        loss = finite(total / s["T"], "mean loss")
        trace.add(f"{prefix}_loss", f"{prefix}: mean position loss", "loss=sum(BCE_t)/T",
                  "Average over positions exactly once, not features or occurrences.", dict(sum=total, T=s["T"]), {f"{prefix}_loss": loss})
        tensors.extend([tensor(f"{prefix}_X", [1, s["T"], 2], ["B", "T", "D"], X, f"{prefix}: freshly gathered features."),
                        tensor(f"{prefix}_logits", [1, s["T"]], ["B", "T"], z, f"{prefix}: actual logits."),
                        tensor(f"{prefix}_probabilities", [1, s["T"]], ["B", "T"], p, f"{prefix}: stable sigmoid outputs.")])
        return dict(X=X, z=z, p=p, loss=loss)

    current = forward(E, U, bias, "initial")
    initial_loss = current["loss"]
    loss_history, E_history, U_history, b_history = [initial_loss], E.tolist(), U.tolist(), [bias]
    initial_gradients = {}
    for k in range(1, s["steps"] + 1):
        dE, dU, dZ, dB = np.zeros(6, dtype=np.float64), np.zeros(2, dtype=np.float64), [], 0.0
        for t, identifier in enumerate(ids):
            # Operation contract is stored (p-y)/T, not exact real tail arithmetic.
            dz = finite(finite(current["p"][t] - targets[t], "p-y") / s["T"], "dZ")
            dZ.append(dz)
            contribution = {}
            for d in range(2):
                c = finite(dz * U[d], "embedding contribution")
                index = 2 * identifier + d
                dE[index] = finite(dE[index] + c, "scatter-add row sum")
                readout_c = finite(dz * current["X"][2 * t + d], "readout contribution")
                dU[d] = finite(dU[d] + readout_c, "readout sum")
                contribution.update({f"contribution{d}": c, f"runningE{identifier}{d}": dE[index], f"readoutContribution{d}": readout_c, f"runningU{d}": dU[d]})
            dB = finite(dB + dz, "bias gradient")
            trace.add(f"step{k}_scatter_{t}", f"Update {k}: scatter-ADD position {t}",
                      "dZ=(p-y)/T; dE[id,d]+=dZ*u_d; dU_d+=dZ*h_d; dB+=dZ",
                      "Use the same old snapshot for every contribution, adding all repeated uses before updating.",
                      dict(t=t, ID=identifier, p=current["p"][t], y=targets[t], T=s["T"], oldU0=U[0], oldU1=U[1], h0=current["X"][2*t], h1=current["X"][2*t+1]),
                      {f"step{k}_dZ{t}": dz, **contribution, "runningB": dB})
        gradient = dict(dU0=dU[0], dU1=dU[1], dB=dB)
        gradient.update({f"dE{j//2}{j%2}": v for j, v in enumerate(dE)})
        gradient.update({f"dZ{t}": v for t, v in enumerate(dZ)})
        if k == 1:
            initial_gradients = dict(gradient)
        trace.add(f"step{k}_gradients", f"Update {k}: complete OLD-parameter gradients", "dE[r,d]=sum_{t:id_t=r}(dZ_t*u_d)",
                  "Unseen rows have zero data gradient; no occurrence-count divisor.", dict(eta=s["eta"]), {f"step{k}_{key}": v for key, v in gradient.items()})
        tensors.extend([tensor(f"step{k}_dE", [3, 2], ["Vocab", "D"], dE, f"Update {k}: old-snapshot scatter sums."),
                        tensor(f"step{k}_dU", [1, 2], ["Output", "D"], dU, f"Update {k}: old-snapshot classifier gradient."),
                        tensor(f"step{k}_dZ", [1, s["T"]], ["B", "T"], dZ, f"Update {k}: mean-loss logit derivatives.")])
        old = {"eta": s["eta"], "oldU0": U[0], "oldU1": U[1], "oldB": bias, **gradient}
        old.update({f"oldE{j//2}{j%2}": v for j, v in enumerate(E)})
        # Build new arrays only after completing ALL old-snapshot derivatives.
        E = np.array([finite(v - finite(s["eta"] * dE[j], "eta*dE"), "updated E") for j, v in enumerate(E)], dtype=np.float64)
        U = np.array([finite(v - finite(s["eta"] * dU[d], "eta*dU"), "updated U") for d, v in enumerate(U)], dtype=np.float64)
        bias = finite(bias - finite(s["eta"] * dB, "eta*dB"), "updated bias")
        updated = {f"step{k}_b": bias, f"step{k}_u0": U[0], f"step{k}_u1": U[1]}
        updated.update({f"step{k}_e{j//2}{j%2}": v for j, v in enumerate(E)})
        trace.add(f"step{k}_update", f"Update {k}: simultaneous SGD", "Enew=Eold-eta*dE; unew=uold-eta*dU; bnew=bold-eta*dB",
                  "Actual unclamped history from the controls, not a resumable intermediate state.", old, updated)
        current = forward(E, U, bias, f"step{k}")
        loss_history.append(current["loss"]); E_history.extend(E.tolist()); U_history.extend(U.tolist()); b_history.append(bias)
    final = dict(finalU0=U[0], finalU1=U[1], finalB=bias)
    final.update({f"finalE{j//2}{j%2}": v for j, v in enumerate(E)})
    tensors.extend([tensor("finalE", [3, 2], ["Vocab", "D"], E, "Actual final embedding parameters."),
                    tensor("finalU", [1, 2], ["Output", "D"], U, "Actual final classifier row."),
                    tensor("lossHistory", [s["steps"]+1], ["Snapshot"], loss_history, "Initial then fresh loss after each full update."),
                    tensor("EHistory", [s["steps"]+1, 3, 2], ["Snapshot", "Vocab", "D"], E_history, "Detached full embedding snapshots, initial first."),
                    tensor("UHistory", [s["steps"]+1, 1, 2], ["Snapshot", "Output", "D"], U_history, "Detached classifier rows, initial first."),
                    tensor("bHistory", [s["steps"]+1], ["Snapshot"], b_history, "Initial and actual updated biases.")])
    changed = sum(E[2*r] != initialE[2*r] or E[2*r+1] != initialE[2*r+1] for r in range(3))
    return trace.result(dict(initialLoss=initial_loss, finalLoss=current["loss"], steps=s["steps"], updatedRows=changed, **trace.outputs, **initial_gradients, **final), tensors)


if __name__ == "__main__":
    run(derive_iv18, DEFAULT_IV18)
