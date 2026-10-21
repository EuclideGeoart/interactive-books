"""IV25: the complete single-head causal self-attention numerical trace.

X -> Q,K,V -> QK transpose -> scale -> mask -> stable softmax -> O=PV.
All 33 stored scalar inputs are validated, including inactive slots.
With a=1/sqrt(2), r=exp(a), the default causal output rows are
(1,0), (1/(1+r),r/(1+r)), ((1+r)/(2+r),(1+r)/(2+r)).
These are real-arithmetic identities, not exact binary64 serializations.
Keep attention_reference.py and value_reference.py beside this program.
"""
from types import MappingProxyType
from attention_reference import ATTENTION_DEFAULTS, attention_trace, guarded, normalize, project, run, score, validated_state
from value_reference import mix_values

DEFAULT_IV25 = MappingProxyType(dict(ATTENTION_DEFAULTS))


@guarded
def derive_iv25(state):
    """Recompute the full chain; return no partial record for an invalid row."""
    s = validated_state(state, attention=True)
    trace = attention_trace()
    # Each stage consumes the real arrays produced by its predecessor.
    projection = project(s, trace)
    scored = score(s, projection, trace)
    normalized = normalize(s, scored, trace)
    mixed = mix_values(s, projection, normalized, trace)
    # Aliases precede ALL flattened trace outputs, including the new mix steps.
    summary = dict(B=s["B"], T=s["T"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projection["aliases"])
    summary.update(scored["aliases"])
    summary.update(normalized["aliases"])
    summary.update(mixed["aliases"])
    return trace.result(summary, [*projection["tensors"], *scored["tensors"],
                                  *normalized["tensors"], *mixed["tensors"]])


if __name__ == "__main__":
    run(derive_iv25, DEFAULT_IV25)
