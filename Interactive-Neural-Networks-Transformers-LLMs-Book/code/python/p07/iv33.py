"""IV-33 — A Complete Transformer Block.

Prerequisites: IV-29, IV-30, IV-31, IV-32. This pre-norm decoder uses
N1=LN1(X); A=MHA(N1,mask); R1=X+A; N2=LN2(R1); F=FFN(N2); Y=R1+F.
Each LayerNorm has its own gamma, beta and positive epsilon; masks retain all
queries. A query with no allowed key makes the ENTIRE result unavailable.

Hand default LN1 rows (.5,-.5),(0,0),(-.5,.5). Set s=exp(1/4),
a=(1-s*s)/(2*(1+s+s*s)). The two real heads have opposite values and,
for these defaults only, equal maps: head0 outputs (.5,.25,a), head1
(-.5,-.25,-a). The actual WO produces A=(0,1),(0,.5),(0,2*a).
R1=(3,2),(2,5/2),(-1,1+2*a). With u=1/sqrt(13) and
v=(1+a)/sqrt((1+a)**2+3)>0, N2=(u,-u),(-1/7,1/7),(-v,v),
F=(u,u/2),(0,-1/14),(0,-v/2), and final rows are
(3+u,2+u/2),(2,17/7),(-1,1+2*a-v/2). These are exact real manual
expressions, not observed binary64 outputs. No claim of training stability.
Zero FFN output leaves Y=R1; zero WO leaves R1=X, but FFN can still change Y.

Keep this wrapper, block_reference.py, ffn_reference.py and
component_reference.py in p07, and unchanged head_reference.py in sibling p06.
The head import is relative to the helper file, independent of the process cwd.
Source only; all execution and validation remain deferred.
"""
from types import MappingProxyType
from block_reference import BLOCK_DEFAULTS, block_state, transformer_block
from component_reference import component_trace, guarded, run

DEFAULT_IV33 = MappingProxyType(dict(BLOCK_DEFAULTS))


@guarded
def derive_iv33(state):
    """Save all 48 actual tensors and every scalar operation in pre-norm order."""
    s = block_state(state)
    trace = component_trace()
    trace.add("setup", "Validate the complete pre-norm block state",
              "N1=LN1(X); A=MHA(N1,mask); R1=X+A; N2=LN2(R1); F=FFN(N2); Y=R1+F",
              "Validate all 81 original fields before selecting active dimensions; both residual additions are always on.",
              s, dict(B=s["B"], T=s["T"], D=2, H=s["H"], Dk=s["Dk"], Dv=s["Dv"], M=3,
                      mode=s["mode"], n1epsilon=s["n1epsilon"], n2epsilon=s["n2epsilon"]))
    block = transformer_block(s, trace)
    summary = dict(block["final_aliases"])
    summary.update(B=s["B"], T=s["T"], H=s["H"], Dk=s["Dk"], Dv=s["Dv"], M=3)
    summary.update(block["aliases"])
    return trace.result(summary, block["tensors"])


if __name__ == "__main__":
    run(derive_iv33, DEFAULT_IV33)
