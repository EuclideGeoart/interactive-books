"""IV-42 — Cross-Entropy, NLL and Perplexity, canonical NumPy source.

Three logit rows each predict classes a/b/EOS. The public target IDs97/98/512
map explicitly to compact rows0/1/2; PAD is not accepted. For each row compute
m=max(z), shifted=z-m, terms=exp(shifted), S=sum(terms), logS=ln(S),
LSE=m+logS and independently nll=(m-z[target])+logS. The factored NLL
avoids subtracting a large rounded LSE and never logs a rounded probability.
Natural logarithms give nats. Every row computes even when its numeric mask0.

Reduce lossSum=sum(mask*nll), count=sum(mask), meanNLL=lossSum/count,
PPL=exp(meanNLL). No valid target means UNAVAILABLE. The weighted mean
logit derivative is (mask/count)*(P-oneHot), with every factor saved.
This analytic derivative is not independent validation and performs no update.

Hand default diagonal unit logits: S=1+2/exp(1), NLL=ln(S), PPL=S.
With Z=exp(1)+2, each diagonal gradient is (exp(1)/Z-1)/3 and each
off-diagonal is 1/(3Z). Uniform zero logits yield NLL=ln3, PPL3.
A common row shift preserves the mathematical P/NLL/gradient; floating-point
representability and cancellation still condition comparisons. Different
tokenizers define different events, so their PPLs are not directly comparable.

Keep language_reference.py beside this file. All reference paths remain unrun.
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
DEFAULT_IV42 = MappingProxyType(dict(_helper.IV42_DEFAULTS))


@_helper.guarded
def derive_iv42(state):
    """Compute stable rows, effective-mask mean NLL/PPL and analytic dLogits."""
    return _helper.derive42(state)


def source_self_check():
    """DEFERRED owner-only assertions; never called on import or CLI query."""
    s = dict(DEFAULT_IV42)
    result = derive_iv42(s)
    assert result["status"] == "defined"
    o, S = result["outputs"], 1 + 2 / math.e
    assert o["validCount"] == 3
    assert math.isclose(o["lossSum"], 3 * math.log(S))
    assert math.isclose(o["meanNLL"], math.log(S)) and math.isclose(o["perplexity"], S)
    uniform = derive_iv42({**s, **{f"z{t}{c}": 0 for t in range(3) for c in range(3)}})
    assert math.isclose(uniform["outputs"]["perplexity"], 3)
    assert derive_iv42({**s, "m0": 0, "m1": 0, "m2": 0})["code"] == "UNAVAILABLE"
    one = derive_iv42({**s, "m0": 0, "m2": 0})
    assert one["outputs"]["validCount"] == 1 and math.isclose(one["outputs"]["meanNLL"], math.log(S))
    assert derive_iv42({**s, "m0": 0, "z00": float("nan")})["code"] == "NONFINITE"
    for patch in ({"z00": 41}, {"y0": 768}, {"m1": 0.5}):
        assert derive_iv42({**s, **patch})["code"] == "INVALID_INPUT"
    assert list(result) == ["status", "outputs", "steps", "tensors"]
    assert len(result["steps"]) == 47 and len(result["tensors"]) == 19
    gradient = next(t["values"] for t in result["tensors"] if t["id"] == "dLogits")
    Z = math.e + 2
    for t in range(3):
        for c in range(3):
            expected = (math.e / Z - 1) / 3 if c == t else 1 / (3 * Z)
            assert math.isclose(gradient[3 * t + c], expected)
    one_gradient = next(t["values"] for t in one["tensors"] if t["id"] == "dLogits")
    assert all(value == 0 and math.copysign(1, value) == 1 for value in one_gradient[:3] + one_gradient[6:])
    tiny = float.fromhex("0x0.0000000000001p-1022")
    near = derive_iv42({**s, "z00": 0, "z01": tiny, "z02": 0})
    assert near["outputs"]["row_0_argmax_nextID"] == 98
    extreme = derive_iv42({**s, "z00": 40, "z01": -40, "z02": -40, "y0": 98})
    assert extreme["outputs"]["row_0_target_nll"] == 80
    assert extreme["outputs"]["row_0_target_contribution"] == 80
    assert extreme["outputs"]["row_0_probability_1_probability"] > 0


if __name__ == "__main__":
    _helper.run(derive_iv42, DEFAULT_IV42)
