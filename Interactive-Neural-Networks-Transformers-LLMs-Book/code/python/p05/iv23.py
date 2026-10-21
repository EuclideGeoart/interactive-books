"""IV23: explicit feature products, query-key sums and sqrt(Dk) scaling.

With the default identity projections, raw rows are [1,0,1], [0,1,1],
[1,1,2]. Scores divide those values by sqrt(2). Scores may be negative
and need not sum to one; this lesson deliberately performs no softmax.
"""
from types import MappingProxyType
from attention_reference import PROJECTION_DEFAULTS, attention_trace, guarded, project, run, score, validated_state

DEFAULT_IV23 = MappingProxyType(dict(PROJECTION_DEFAULTS))


@guarded
def derive_iv23(state):
    """Trace the active projections and every scaled query-key dot product."""
    s = validated_state(state, attention=False)
    trace = attention_trace()
    projection = project(s, trace)
    scored = score(s, projection, trace)
    summary = dict(B=s["B"], T=s["T"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projection["aliases"])
    summary.update(scored["aliases"])
    return trace.result(summary, [*projection["tensors"], *scored["tensors"]])


if __name__ == "__main__":
    run(derive_iv23, DEFAULT_IV23)
