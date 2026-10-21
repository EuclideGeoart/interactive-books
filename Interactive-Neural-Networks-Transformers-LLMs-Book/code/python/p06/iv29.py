"""IV-29 — Head Concatenation and Output Projection.

Prerequisites: IV-28 and II.10. Copy actual OHeads into C[b,t,h*Dv+f],
pack WO by the same named head/feature identity, then explicitly compute Y=C WO.
Default active WO rows are (1,1),(1,-1). For e=exp(1), hand algebra gives Y
[(1,1),(1/2+e/(1+e),1/2-e/(1+e)),(4e/(1+2e),0)]. These expressions are
real-arithmetic identities, not executed floating-point values. A signed Y is
expected: concatenation is not averaging, and WO is not a probability map.
No bias, residual, dropout, normalization or output softmax is hidden here.
Keep head_reference.py beside this program.
"""
from types import MappingProxyType
from head_reference import OUTPUT_HEAD_DEFAULTS, attend_heads, guarded, head_state, head_trace, join_heads, project_heads, run

DEFAULT_IV29 = MappingProxyType(dict(OUTPUT_HEAD_DEFAULTS))


@guarded
def derive_iv29(state):
    """Trace real head values through concatenation and every WO contribution."""
    s = head_state(state, 29)
    trace = head_trace()
    projected = project_heads(s, trace)
    attended = attend_heads(s, projected, trace)
    joined = join_heads(s, attended, trace)
    summary = dict(B=s["B"], T=s["T"], H=s["H"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projected["aliases"])
    summary.update(attended["aliases"])
    summary.update(joined["aliases"])
    return trace.result(summary, [*projected["tensors"], *attended["tensors"], *joined["tensors"]])


if __name__ == "__main__":
    run(derive_iv29, DEFAULT_IV29)
