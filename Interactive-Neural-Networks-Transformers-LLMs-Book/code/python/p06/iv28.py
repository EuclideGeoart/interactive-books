"""IV-28 — Independent Attention Heads.

Prerequisite: IV-27. Each batch/head/query gets its own scaled score row,
allowed-key stable softmax and actual weighted value output. Mode 1 is causal;
0 permits all keys, 2 uses key-validity flags, 3 intersects causal and validity.
Queries remain present. Any fully masked row makes the whole result unavailable.
With default widths 1 and e=exp(1), hand algebra gives head0 outputs
[1,1/2,2e/(1+2e)] and head1 [0,e/(1+e),2e/(1+2e)]. Heads can agree too:
at default Dk=2 their swapped-coordinate dot products coincide. These are
real-arithmetic identities, not binary64 run output. Keep head_reference.py here.
"""
from types import MappingProxyType
from head_reference import ATTENTION_HEAD_DEFAULTS, attend_heads, guarded, head_state, head_trace, project_heads, run

DEFAULT_IV28 = MappingProxyType(dict(ATTENTION_HEAD_DEFAULTS))


@guarded
def derive_iv28(state):
    """Project, split, attend independently, then expose each real head output."""
    s = head_state(state, 28)
    trace = head_trace()
    projected = project_heads(s, trace)
    attended = attend_heads(s, projected, trace)
    summary = dict(B=s["B"], T=s["T"], H=s["H"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projected["aliases"])
    summary.update(attended["aliases"])
    # Stage results are local: combine their tensors explicitly, exactly once.
    return trace.result(summary, [*projected["tensors"], *attended["tensors"]])


if __name__ == "__main__":
    run(derive_iv28, DEFAULT_IV28)
