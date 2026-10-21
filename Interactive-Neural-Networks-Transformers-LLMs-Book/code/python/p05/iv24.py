"""IV24: causal/padding key masks and stable rowwise softmax.

Mode 0 permits all keys, 1 is causal, 2 masks invalid keys, 3 combines both.
The validity bits are shared across batches and never delete queries.
With a=1/sqrt(2), r=exp(a), default causal probabilities have rows
[1,0,0], [1/(1+r),r/(1+r),0], [1/(2+r),1/(2+r),r/(2+r)].
These are real-arithmetic identities, not binary64 exactness promises.
IV25 will add weighted value mixing; no output O is computed here.
"""
from types import MappingProxyType
from attention_reference import ATTENTION_DEFAULTS, attention_trace, guarded, normalize, project, run, score, validated_state

DEFAULT_IV24 = MappingProxyType(dict(ATTENTION_DEFAULTS))


@guarded
def derive_iv24(state):
    """Trace masks and probabilities; any fully masked row makes all unavailable."""
    s = validated_state(state, attention=True)
    trace = attention_trace()
    projection = project(s, trace)
    scored = score(s, projection, trace)
    normalized = normalize(s, scored, trace)
    summary = dict(B=s["B"], T=s["T"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projection["aliases"])
    summary.update(scored["aliases"])
    summary.update(normalized["aliases"])
    return trace.result(summary, [*projection["tensors"], *scored["tensors"], *normalized["tensors"]])


if __name__ == "__main__":
    run(derive_iv24, DEFAULT_IV24)
