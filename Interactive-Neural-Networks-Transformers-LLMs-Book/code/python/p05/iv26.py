"""IV26: compare masks using the same complete attention computation.

Mode 0 (the default) permits all keys; 1 is causal; 2 applies key validity;
3 intersects causal and validity rules. Queries remain in every mode.
For identity defaults, put a=1/sqrt(2), r=exp(a). Bidirectional query 0
has P=(r,1,r)/(1+2r), hence O=(2r,1+r)/(1+2r); causal O is (1,0).
Padding-only valid2=0 gives O rows (r,1)/(1+r), (1,r)/(1+r), (1/2,1/2).
A fully masked query makes the entire result unavailable, never a zero row.
Keep attention_reference.py and value_reference.py beside this program.
"""
from types import MappingProxyType
from attention_reference import ATTENTION_DEFAULTS, attention_trace, guarded, normalize, project, run, score, validated_state
from value_reference import mix_values

DEFAULT_IV26 = MappingProxyType(dict(ATTENTION_DEFAULTS, mode=0))


@guarded
def derive_iv26(state):
    """Recompute projections through weighted values for the selected mask."""
    s = validated_state(state, attention=True)
    trace = attention_trace()
    projection = project(s, trace)
    scored = score(s, projection, trace)
    # Shared validity masks keys in every batch; it does not remove queries.
    normalized = normalize(s, scored, trace)
    mixed = mix_values(s, projection, normalized, trace)
    summary = dict(B=s["B"], T=s["T"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projection["aliases"])
    summary.update(scored["aliases"])
    summary.update(normalized["aliases"])
    summary.update(mixed["aliases"])
    return trace.result(summary, [*projection["tensors"], *scored["tensors"],
                                  *normalized["tensors"], *mixed["tensors"]])


if __name__ == "__main__":
    run(derive_iv26, DEFAULT_IV26)
