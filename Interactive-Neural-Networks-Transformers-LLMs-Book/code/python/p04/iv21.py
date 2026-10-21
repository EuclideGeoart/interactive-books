"""IV21: actual autonomous states and signed initial-state sensitivities.

The fixed gate is independent of state and time. It is neither a learned LSTM
nor a guarantee against vanishing or exploding products of local Jacobians.
"""
import numpy as np
from recurrent_reference import Trace, activate, finite, fixed_state, guarded, run, tensor

DEFAULT_IV21 = dict(h0=1, alpha=0.5, T=8, f=0.75, activation=0)


@guarded
def derive_iv21(state):
    """Compare two independent scalar chains, including the actual initial point."""
    bounds = dict(h0=(-10, 10), alpha=(-4, 4), T=(1, 16), f=(0, 1), activation=(0, 1))
    s = fixed_state(state, DEFAULT_IV21, bounds, ("T", "activation"))
    T, trace = s["T"], Trace()
    plain_states = np.empty(T + 1, dtype=np.float64)
    gate_states = np.empty(T + 1, dtype=np.float64)
    plain_sensitivity = np.empty(T + 1, dtype=np.float64)
    gate_sensitivity = np.empty(T + 1, dtype=np.float64)
    plain_jacobian = np.empty((T, 1, 1), dtype=np.float64)
    gate_jacobian = np.empty((T, 1, 1), dtype=np.float64)
    plain_states[0], gate_states[0] = s["h0"], s["h0"]
    plain_sensitivity[0], gate_sensitivity[0] = 1.0, 1.0
    trace.add("initial", "Both autonomous chains start from the same explicit h0",
              "h_0=s_0=h0; dh_0/dh0=ds_0/dh0=1",
              "Sensitivity is the signed derivative with respect to the initial state. There is no hidden loss, norm, training or measured accuracy.",
              s, dict(plainState=s["h0"], gateState=s["h0"], plainSensitivity=1, gateSensitivity=1))

    for t in range(1, T + 1):
        previous_plain = float(plain_states[t - 1])
        plain_product = finite(s["alpha"] * previous_plain, "plain alpha*previous")
        plain, plain_slope = activate(plain_product, s["activation"])
        local_plain = finite(s["alpha"] * plain_slope, "plain local Jacobian")
        sensitivity_plain = finite(float(plain_sensitivity[t - 1]) * local_plain, "plain running sensitivity")
        plain_states[t], plain_sensitivity[t], plain_jacobian[t - 1, 0, 0] = plain, sensitivity_plain, local_plain
        trace.add(f"plain_{t}", f"Plain chain time {t}",
                  "product=alpha*previousState; candidate=a(product); localJacobian=alpha*aSlope; sensitivity=previousSensitivity*localJacobian",
                  "This chain uses its own previous plain state. The running signed product is the derivative with respect to h0.",
                  dict(t=t, previousState=previous_plain, alpha=s["alpha"], activation=s["activation"], previousSensitivity=plain_sensitivity[t - 1]),
                  dict(previousState=previous_plain, product=plain_product, candidate=plain, activationSlope=plain_slope,
                       localJacobian=local_plain, sensitivity=sensitivity_plain, state=plain))

        # The gated candidate always uses its OWN branch, including when f=1.
        previous_gate = float(gate_states[t - 1])
        gate_product = finite(s["alpha"] * previous_gate, "gate alpha*previous")
        candidate, candidate_slope = activate(gate_product, s["activation"])
        candidate_weight = finite(1.0 - s["f"], "1-f")
        retained = finite(s["f"] * previous_gate, "retained old state")
        weighted_candidate = finite(candidate_weight * candidate, "weighted own candidate")
        gate_state = finite(retained + weighted_candidate, "gate state")
        candidate_jacobian = finite(s["alpha"] * candidate_slope, "gate candidate local Jacobian")
        weighted_jacobian = finite(candidate_weight * candidate_jacobian, "weighted candidate Jacobian")
        local_gate = finite(s["f"] + weighted_jacobian, "gate local Jacobian")
        sensitivity_gate = finite(float(gate_sensitivity[t - 1]) * local_gate, "gate running sensitivity")
        gate_states[t], gate_sensitivity[t], gate_jacobian[t - 1, 0, 0] = gate_state, sensitivity_gate, local_gate
        trace.add(f"gate_{t}", f"Fixed-gate chain time {t}",
                  "candidate=a(alpha*previousState); state=f*previousState+(1-f)*candidate; localJacobian=f+(1-f)*(alpha*aSlope); sensitivity=previousSensitivity*localJacobian",
                  "Compute the candidate from this branch’s own previous gated state, even at f=1. f is constant, independent of state for this derivative; this is not a learned LSTM/GRU gate.",
                  dict(t=t, previousState=previous_gate, alpha=s["alpha"], f=s["f"], activation=s["activation"], previousSensitivity=gate_sensitivity[t - 1]),
                  dict(previousState=previous_gate, product=gate_product, candidate=candidate, activationSlope=candidate_slope,
                       candidateWeight=candidate_weight, retained=retained, weightedCandidate=weighted_candidate,
                       candidateJacobian=candidate_jacobian, weightedJacobian=weighted_jacobian,
                       localJacobian=local_gate, sensitivity=sensitivity_gate, state=gate_state))

    tensors = [
        tensor("plainStates", [T + 1], ["State"], plain_states, "Actual plain chain states, starting at time zero."),
        tensor("gateStates", [T + 1], ["State"], gate_states, "Actual independent fixed-gate chain states, starting at time zero."),
        tensor("plainSensitivity", [T + 1], ["State"], plain_sensitivity, "Signed products of actual plain local Jacobians; initial value 1."),
        tensor("gateSensitivity", [T + 1], ["State"], gate_sensitivity, "Signed products of actual fixed-gate local Jacobians; initial value 1."),
        tensor("plainLocalJacobian", [T, 1, 1], ["T", "OutputH", "InputH"], plain_jacobian,
               "Each scalar local Jacobian is logically [1,1]; signed, unclamped."),
        tensor("gateLocalJacobian", [T, 1, 1], ["T", "OutputH", "InputH"], gate_jacobian,
               "Each fixed-gate scalar local Jacobian is logically [1,1]; evaluated on its own branch."),
    ]
    return trace.result(dict(finalPlain=plain_states[T], finalGate=gate_states[T],
                             sensitivityPlain=plain_sensitivity[T], sensitivityGate=gate_sensitivity[T],
                             T=T, alpha=s["alpha"], f=s["f"], activation=s["activation"]), tensors)


if __name__ == "__main__":
    run(derive_iv21, DEFAULT_IV21)
