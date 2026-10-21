"""IV-32 — Position-Wise Feed-Forward Networks.

Prerequisites: IV-30 and IV-09. For EACH token, F=ReLU(X W1+b1) W2+b2,
with X[B,T,2], W1[2,3], b1[3], W2[3,2], b2[2]. M=3 is the hidden-feature
width, not a number of attention heads. Shared parameters do not mix tokens.

Hand default preactivations (3,1,2),(2,2,0),(-1,1,-2) become
(3,1,2),(2,2,0),(0,1,0). First output feature: products (1.5,0,.5),
running sums (1.5,1.5,2), then bias0 -> 2. Second: (0,-.5,.5),
running (0,-.5,0), then bias0 -> 0. Other token outputs are (1,-1),(0,-.5).
These are hand derivations, not executed output. ReLU can discard information;
equal outputs do not establish equal inputs. No residual or training here.
Keep ffn_reference.py and component_reference.py beside this wrapper.
Runtime validation remains deferred.
"""
from types import MappingProxyType
from component_reference import component_trace, guarded, run, tensor
from ffn_reference import FFN_DEFAULTS, feed_forward, ffn_state

DEFAULT_IV32 = MappingProxyType(dict(FFN_DEFAULTS))


@guarded
def derive_iv32(state):
    """Save the input, seven actual FFN tensors and every ordered scalar record."""
    s = ffn_state(state)
    B, T = s["B"], s["T"]
    trace = component_trace()
    trace.add("setup", "Validate the complete position-wise FFN state",
              "D=2; M=3; F=ReLU(X W1+b1) W2+b2",
              "Every inactive X field and every shared parameter is validated before selecting active tokens.",
              s, dict(B=B, T=T, D=2, M=3))
    X = tensor("X", [B, T, 2], ["B", "T", "D"],
               [s[f"x{b}{t}{d}"] for b in range(B) for t in range(T) for d in range(2)],
               "Active token rows; the two features of each token enter its own FFN path.")
    stage = feed_forward(s, X, trace)
    aliases = stage["aliases"]
    summary = {key: value for key, value in aliases.items() if key.startswith("f")}
    summary.update(B=B, T=T, M=3)
    summary.update({key: value for key, value in aliases.items() if not key.startswith("f")})
    return trace.result(summary, [X, *stage["tensors"]])


if __name__ == "__main__":
    run(derive_iv32, DEFAULT_IV32)
