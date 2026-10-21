"""IV-27 — Separating Attention Heads and Dimensions.

Prerequisite: IV-25. Reshape concatenated projections into named head axes,
then separately permute axes (0,2,1,3). H counts heads; Dk/Dv count features
within one head. Both original input features remain in every projection.
Default Q/K/V concatenated flat storage [1,0,0,1,1,1] is unchanged by reshape;
the head-major permutation has flat storage [1,0,1,0,1,1]. These are hand
index identities, not recorded execution results. Keep head_reference.py here.
"""
from types import MappingProxyType
from head_reference import HEAD_DEFAULTS, guarded, head_state, head_trace, project_heads, run

DEFAULT_IV27 = MappingProxyType(dict(HEAD_DEFAULTS))


@guarded
def derive_iv27(state):
    """Trace real projections, storage-preserving splits and head permutations."""
    s = head_state(state, 27)
    trace = head_trace()
    projected = project_heads(s, trace)
    summary = dict(B=s["B"], T=s["T"], H=s["H"], Dk=s["Dk"], Dv=s["Dv"])
    summary.update(projected["aliases"])
    # All flattened trace outputs follow the dimension and projection aliases.
    return trace.result(summary, projected["tensors"])


if __name__ == "__main__":
    run(derive_iv27, DEFAULT_IV27)
