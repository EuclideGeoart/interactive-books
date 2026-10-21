"""IV-41 — Teacher Forcing and Shifted Targets, canonical NumPy source.

Four physical slots store a/b, optional last EOS, and a contiguous PAD tail.
Three physical rows align input=s[t] and target=s[t+1]. Teacher forcing feeds
that actual input, not a previous prediction. All parameters and slots validate
before sequence semantics. EOS=512 is a prediction class, but never an active
input. PAD=768 has no class, probability, NLL or embedding gather.

Hand default [a,b,EOS,PAD]: row0 a->b and row1 b->EOS each have
P=1/(exp(1)+2), NLL=ln(exp(1)+2). Row2 EOS->PAD is UNCOMPUTED.
The valid count is2; lossSum=2ln(Z), meanNLL=ln(Z), perplexity=Z.
A manually masked non-PAD row still computes its real distribution/loss, then
contributes zero to BOTH numerator and denominator. This differs from PAD,
which stores no fake loss. No valid targets means UNAVAILABLE, never PPL1.

Keep language_reference.py beside this file. Loading is __file__-relative.
All actual calculations and deferred self-check declarations remain unrun.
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
DEFAULT_IV41 = MappingProxyType(dict(_helper.IV41_DEFAULTS))


@_helper.guarded
def derive_iv41(state):
    """Align physical rows, omit PAD gathers, and reduce effective target masks."""
    return _helper.derive41(state)


def source_self_check():
    """DEFERRED owner-only assertions; never called on import or CLI query."""
    s = dict(DEFAULT_IV41)
    result = derive_iv41(s)
    assert result["status"] == "defined"
    o, Z = result["outputs"], math.e + 2
    assert o["validCount"] == 2
    assert math.isclose(o["lossSum"], 2 * math.log(Z))
    assert math.isclose(o["meanNLL"], math.log(Z)) and math.isclose(o["perplexity"], Z)
    masked = derive_iv41({**s, "m0": 0})
    assert masked["outputs"]["validCount"] == 1
    assert math.isclose(masked["outputs"]["meanNLL"], math.log(Z))
    for patch in ({"m0": 0, "m1": 0, "m2": 0}, {"s1": 768, "s2": 768}):
        assert derive_iv41({**s, **patch})["code"] == "UNAVAILABLE"
    for patch in ({"s0": 512}, {"s1": 768}, {"s1": 512, "s2": 97}, {"s3": 97}):
        assert derive_iv41({**s, **patch})["code"] == "INVALID_INPUT"
    assert derive_iv41({**s, "m2": True})["code"] == "NONFINITE"
    assert derive_iv41({**s, "e11": float("inf")})["code"] == "NONFINITE"
    assert list(result) == ["status", "outputs", "steps", "tensors"]
    assert len(result["steps"]) == 35 and len(result["tensors"]) == 31
    tensors = {t["id"]: t for t in result["tensors"]}
    masked_tensors = {t["id"]: t for t in masked["tensors"]}
    assert tensors["ComputedPositions"]["values"] == [0, 1]
    assert tensors["TargetRows"]["values"] == [1, 2, -1]
    assert tensors["Computed"]["values"] == [1, 1, 0]
    assert tensors["NLL"]["shape"] == [2]
    assert tensors["NLL"]["values"] == masked_tensors["NLL"]["values"]
    assert masked_tensors["Weights"]["values"] == [0, 1]
    assert [step["id"] for step in result["steps"] if step["id"].startswith("row_2_")] == ["row_2_alignment"]
    unequal = derive_iv41({**s, "s2": 98, "m0": 0})
    assert math.isclose(unequal["outputs"]["meanNLL"], math.log(Z) - 1)
    full = derive_iv41({**s, "s2": 97, "s3": 512})
    assert len(full["steps"]) == 50 and full["outputs"]["validCount"] == 3


if __name__ == "__main__":
    _helper.run(derive_iv41, DEFAULT_IV41)
