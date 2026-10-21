"""IV-40 — Autoregressive Next-Token Prediction, canonical NumPy source.

A disclosed one-token receptive field uses h=E[current a/b row], then
z[c]=(h[0]*U[0,c]+h[1]*U[1,c])+bias[c]. Earlier prefix tokens are visible
context but outside this model's receptive field. A future target NEVER enters
these logits. Public IDs a=97,b=98,EOS=512 name prediction classes0,1,2;
E has only two content rows because EOS is never a current input here.

Hand default: let e=exp(1), Z=e+2. For a,b,a the logit rows are
[1,0,0],[0,1,0],[1,0,0]. The observed transitions b|a and a|b each have
P=1/Z and NLL=ln(Z). Their actual conditional chain is
P(x1,x2|x0)=1/Z**2 with total NLL=2ln(Z); no probability for x0 is
invented. The final next distribution chooses a with probability e/Z.
For T=1 the observed-transition product is the empty product1 and its NLL0;
this is a definition, not evidence that prediction succeeded.

Keep language_reference.py beside this file. The file-relative loader works
from any process cwd. All source/self-checks remain unexecuted under the hold.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType

_helper_spec = importlib.util.spec_from_file_location(
    "_p10_language_reference", Path(__file__).resolve().with_name("language_reference.py"))
if _helper_spec is None or _helper_spec.loader is None:
    raise ImportError("Cannot load the adjacent canonical language_reference.py.")
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)
DEFAULT_IV40 = MappingProxyType(dict(_helper.IV40_DEFAULTS))


@_helper.guarded
def derive_iv40(state):
    """Validate all fields, compute causal rows, then score observed transitions."""
    return _helper.derive40(state)


def source_self_check():
    """DEFERRED owner-only assertions; never called on import or CLI query."""
    s = dict(DEFAULT_IV40)
    result = derive_iv40(s)
    assert result["status"] == "defined"
    o = result["outputs"]
    Z = math.e + 2
    assert o["contextLength"] == 3 and o["nextID"] == 97
    assert math.isclose(o["nextProbability"], math.e / Z)
    assert math.isclose(o["likelihood"], 1 / Z ** 2)
    assert math.isclose(o["conditionalNLL"], 2 * math.log(Z))
    one = derive_iv40({**s, "T": 1})
    assert one["outputs"]["conditionalNLL"] == 0 and one["outputs"]["likelihood"] == 1
    # Even a slot beyond T must validate before any computation.
    assert derive_iv40({**s, "T": 1, "x2": 512})["code"] == "INVALID_INPUT"
    assert derive_iv40({**s, "T": 1, "e11": float("nan")})["code"] == "NONFINITE"
    assert derive_iv40({**s, "e11": 10 ** 10000})["code"] == "NONFINITE"
    assert list(result) == ["status", "outputs", "steps", "tensors"]
    assert len(result["steps"]) == 45 and len(result["tensors"]) == 28
    assert len(one["steps"]) == 15 and len(one["tensors"]) == 20
    assert not any(t["id"] in ("NLL", "TargetIDs", "TargetPositions") for t in one["tensors"])
    original_logits = next(t["values"] for t in result["tensors"] if t["id"] == "Logits")
    future = derive_iv40({**s, "x2": 98})
    future_logits = next(t["values"] for t in future["tensors"] if t["id"] == "Logits")
    assert future_logits[:6] == original_logits[:6]
    past = derive_iv40({**s, "x0": 98})
    assert next(t["values"] for t in past["tensors"] if t["id"] == "Logits")[6:] == original_logits[6:]
    # Each call owns its detached records; an earlier result cannot change.
    saved = result["tensors"][0]["values"][:]
    changed = derive_iv40({**s, "e00": 2})
    changed["tensors"][0]["values"][0] = -999
    assert result["tensors"][0]["values"] == saved


if __name__ == "__main__":
    _helper.run(derive_iv40, DEFAULT_IV40)
