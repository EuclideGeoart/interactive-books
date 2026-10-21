"""IV19: source identity, order, active prefixes and shared recurrent state."""
from recurrent_reference import RECURRENT_BOUNDS, RECURRENT_DEFAULTS, Trace, fixed_state, forward, guarded, run

DEFAULT_IV19 = dict(RECURRENT_DEFAULTS)


@guarded
def derive_iv19(state):
    """Compute the ordered scalar recurrence from an explicit fresh initial state."""
    s = fixed_state(state, DEFAULT_IV19, RECURRENT_BOUNDS, ("T", "activation", "order"))
    trace = Trace()
    current = forward(s, trace)
    summary = dict(finalState=float(current["states"][0, s["T"], 0]),
                   T=s["T"], activation=s["activation"], order=s["order"])
    summary.update({f"h{t}": current["states"][0, t, 0] for t in range(s["T"] + 1)})
    return trace.result(summary, current["tensors"])


if __name__ == "__main__":
    run(derive_iv19, DEFAULT_IV19)
