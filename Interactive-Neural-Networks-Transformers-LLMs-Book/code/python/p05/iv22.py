"""IV22: queries, keys and values from explicit row-feature projections.

Defaults use identity weights. For the nonsymmetric worked example set
WQ=[[1,2],[0,1]], WK=[[0,1],[1,0]], WV=[[1,-1],[2,0]]. Each helper trace
records both scalar products and their sum; no semantic learning is claimed.
"""
from types import MappingProxyType
from attention_reference import PROJECTION_DEFAULTS, attention_trace, guarded, project, run, validated_state

DEFAULT_IV22 = MappingProxyType(dict(PROJECTION_DEFAULTS))


@guarded
def derive_iv22(state):
    """Return active Q/K/V arrays, their named tensors and every scalar product."""
    s = validated_state(state, attention=False)
    trace = attention_trace()
    projection = project(s, trace)
    summary = dict(B=s["B"], T=s["T"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projection["aliases"])
    return trace.result(summary, projection["tensors"])


if __name__ == "__main__":
    run(derive_iv22, DEFAULT_IV22)
