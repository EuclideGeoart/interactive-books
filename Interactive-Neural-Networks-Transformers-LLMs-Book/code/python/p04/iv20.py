"""IV20: final-state squared loss, full/truncated BPTT and simultaneous SGD.

Truncation holds the saved boundary state fixed for parameter partials. Its
boundary adjoint is visible, but propagation before that boundary is stopped.
"""
import numpy as np
from recurrent_reference import RECURRENT_BOUNDS, RECURRENT_DEFAULTS, Trace, finite, fixed_state, forward, guarded, run, tensor

DEFAULT_IV20 = {**RECURRENT_DEFAULTS, "v": 1, "c": 0, "y": 1, "eta": 0.125, "horizon": 3}


@guarded
def derive_iv20(state):
    """Differentiate one old snapshot, update once, then recompute the full sequence."""
    bounds = {**RECURRENT_BOUNDS, "v": (-2, 2), "c": (-2, 2), "y": (-2, 2),
              "eta": (0, 1), "horizon": (1, 3)}
    s = fixed_state(state, DEFAULT_IV20, bounds, ("T", "activation", "order", "horizon"))
    T, trace = s["T"], Trace()
    initial = forward(s, trace, "initial")

    def readout(h, v, c, prefix):
        product = finite(v * h, "v*hT")
        prediction = finite(product + c, "prediction")
        error = finite(prediction - s["y"], "error")
        square = finite(error * error, "error square")
        loss = finite(square / 2.0, "half squared loss")
        trace.add(f"{prefix}_readout", f"{prefix}: final-state prediction and loss",
                  "product=v*hT; prediction=product+c; error=prediction-y; loss=error²/2",
                  "One scalar final-state loss, with no time or batch averaging. Prediction is a real number, not a sigmoid probability.",
                  dict(hT=h, v=v, c=c, y=s["y"]),
                  dict(product=product, prediction=prediction, error=error, square=square, loss=loss))
        return dict(prediction=prediction, error=error, loss=loss)

    before = readout(float(initial["states"][0, T, 0]), s["v"], s["c"], "initial")
    used = min(s["horizon"], T)
    cut = T - used
    full_bptt = int(cut == 0)
    dH = np.zeros((1, T + 1, 1), dtype=np.float64)
    dZ = np.zeros((1, T, 1), dtype=np.float64)
    dX = np.zeros((1, T, 1), dtype=np.float64)
    contribution_wx = np.zeros((1, T, 1), dtype=np.float64)
    contribution_wh = np.zeros((1, T, 1), dtype=np.float64)
    contribution_b = np.zeros((1, T, 1), dtype=np.float64)
    dH[0, T, 0] = finite(before["error"] * s["v"], "final state adjoint")
    dv = finite(before["error"] * float(initial["states"][0, T, 0]), "readout gradient dV")
    dc = before["error"]
    trace.add("backward_seed",
              "Full BPTT: seed the original loss derivative" if full_bptt else "Truncated surrogate: seed after saving a fixed boundary",
              "usedHorizon=min(horizon,T); cut=T-usedHorizon; dH_T=error*v; dV=error*hT; dC=error",
              "Differentiate the full original sequence objective using all old shared parameters." if full_bptt else
              "Treat the current saved h_cut as a constant for parameter partials. Earlier input/state propagation is stopped; these are not full original-loss derivatives.",
              dict(error=before["error"], v=s["v"], hT=initial["states"][0, T, 0],
                   horizon=s["horizon"], T=T, savedBoundary=initial["states"][0, cut, 0]),
              dict(usedHorizon=used, cut=cut, fullBPTT=full_bptt, dHT=dH[0, T, 0], dV=dv, dC=dc))
    dwx, dwh, db = 0.0, 0.0, 0.0

    # Reverse only the declared suffix; untouched earlier slots remain exact zero.
    for t in range(T, cut, -1):
        i = t - 1
        dZ[0, i, 0] = finite(float(dH[0, t, 0]) * float(initial["slopes"][0, i, 0]), "dZ")
        dz = float(dZ[0, i, 0])
        contribution_wx[0, i, 0] = finite(dz * float(initial["X"][0, i, 0]), "dWx contribution")
        contribution_wh[0, i, 0] = finite(dz * float(initial["states"][0, i, 0]), "dWh contribution")
        contribution_b[0, i, 0] = dz
        dwx = finite(dwx + float(contribution_wx[0, i, 0]), "running dWx")
        dwh = finite(dwh + float(contribution_wh[0, i, 0]), "running dWh")
        db = finite(db + float(contribution_b[0, i, 0]), "running dB")
        dH[0, i, 0] = finite(dz * s["wh"], "previous state adjoint")
        dX[0, i, 0] = finite(dz * s["wx"], "ordered input derivative")
        trace.add(f"backward_{t}", f"Reverse time {t}: add shared parameter contributions",
                  "dZ=dH*slope; dWx_t=dZ*x; dWh_t=dZ*previousState; dB_t=dZ; sums+=contributions; dHprev=dZ*oldWh; dX=dZ*oldWx",
                  "All local factors and running sums use the same old wx, wh, b, v, c. Time states are distinct; the parameter identities are shared.",
                  dict(t=t, dH=dH[0, t, 0], slope=initial["slopes"][0, i, 0], x=initial["X"][0, i, 0],
                       previousState=initial["states"][0, i, 0], wx=s["wx"], wh=s["wh"]),
                  dict(dZ=dz, contributionWx=contribution_wx[0, i, 0], contributionWh=contribution_wh[0, i, 0],
                       contributionB=contribution_b[0, i, 0], runningWx=dwx, runningWh=dwh, runningB=db,
                       dHprev=dH[0, i, 0], dX=dX[0, i, 0]))

    boundary_adjoint = float(dH[0, cut, 0])
    dh0 = float(dH[0, 0, 0]) if cut == 0 else 0.0
    trace.add("boundary",
              "Reached the genuine initial-state derivative" if full_bptt else "Stop propagation at the saved boundary",
              "boundaryAdjoint=dH_cut; dH0=boundaryAdjoint if cut=0 else 0",
              "This adjoint is the full loss sensitivity to h0." if full_bptt else
              "boundaryAdjoint reports sensitivity to the saved boundary value, which may be nonzero. Do not propagate it to earlier states or inputs. Earlier zeros express stop-gradient in the declared surrogate.",
              dict(savedBoundary=initial["states"][0, cut, 0], cut=cut),
              dict(boundaryAdjoint=boundary_adjoint, dH0=dh0))
    names = ("wx", "wh", "b", "v", "c")
    parameters = np.array([s[name] for name in names], dtype=np.float64)
    gradients = np.array([dwx, dwh, db, dv, dc], dtype=np.float64)
    updated_parameters = np.empty(5, dtype=np.float64)
    updated = dict(s)
    update_inputs, update_outputs = dict(eta=s["eta"]), {}
    # All old-snapshot derivatives are finished before constructing updated state.
    for j, name in enumerate(names):
        decrement = finite(s["eta"] * float(gradients[j]), f"eta*d{name}")
        updated[name] = finite(s[name] - decrement, f"updated {name}")
        updated_parameters[j] = updated[name]
        update_inputs.update({f"old_{name}": s[name], f"gradient_{name}": gradients[j]})
        update_outputs.update({f"decrement_{name}": decrement, f"updated_{name}": updated[name]})
    trace.add("update", "One simultaneous update from the complete old gradient",
              "thetaNew=thetaOld-eta*gradient for wx,wh,b,v,c",
              "Finish every gradient before changing parameters. Inputs, order, h0 and target stay fixed. Finite updated parameters are not clipped to starting-control bounds. Controls remain the starting state.",
              update_inputs, update_outputs)
    after_forward = forward(updated, trace, "updated")
    after = readout(float(after_forward["states"][0, T, 0]), updated["v"], updated["c"], "updated")
    tensors = [*initial["tensors"], *after_forward["tensors"],
        tensor("dH", [1, T + 1, 1], ["B", "State", "H"], dH,
               "Adjoints on the differentiated suffix, including the saved boundary adjoint. Earlier slots are stopped zeros."),
        tensor("dZ", [1, T, 1], ["B", "T", "H"], dZ, "Active ordered preactivation partials; before cut, stopped zero."),
        tensor("dX", [1, T, 1], ["B", "T", "D"], dX, "ORDERED active input partials; before cut, stopped zero, not full-loss derivatives."),
        tensor("contributionWx", [1, T, 1], ["B", "T", "H"], contribution_wx, "Per-time shared wx contributions."),
        tensor("contributionWh", [1, T, 1], ["B", "T", "H"], contribution_wh, "Per-time shared wh contributions."),
        tensor("contributionB", [1, T, 1], ["B", "T", "H"], contribution_b, "Per-time shared bias contributions."),
        tensor("parameters", [5], ["Parameter"], parameters, "Old parameters in order wx,wh,b,v,c."),
        tensor("gradients", [5], ["Parameter"], gradients,
               "Old-snapshot original-loss gradients if full; otherwise fixed-boundary surrogate partials. Order wx,wh,b,v,c."),
        tensor("updatedParameters", [5], ["Parameter"], updated_parameters, "Actual simultaneous updated parameters, order wx,wh,b,v,c."),
        tensor("lossHistory", [2], ["Snapshot"], np.array([before["loss"], after["loss"]], dtype=np.float64),
               "Initial and freshly recomputed complete sequence loss. No guaranteed decrease."),
    ]
    summary = dict(initialLoss=before["loss"], finalLoss=after["loss"], usedHorizon=used, cut=cut,
                   loss=before["loss"], error=before["error"], prediction=before["prediction"], updatedPrediction=after["prediction"],
                   fullBPTT=full_bptt, boundaryAdjoint=boundary_adjoint, dWx=dwx, dWh=dwh, dB=db, dV=dv, dC=dc, dH0=dh0)
    summary.update({f"dX{i}": dX[0, i, 0] for i in range(T)})
    summary.update(updatedWx=updated["wx"], updatedWh=updated["wh"], updatedB=updated["b"], updatedV=updated["v"], updatedC=updated["c"])
    return trace.result(summary, tensors)


if __name__ == "__main__":
    run(derive_iv20, DEFAULT_IV20)
