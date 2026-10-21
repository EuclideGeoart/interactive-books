"""IV45 — From Logits to the Next Token, full canonical chapter record.

Keep choice_reference.py adjacent. NumPy and the standard library are the
only dependencies. Default, complete replacement JSON and '-' stdin all
return the full ordered record. All execution and checks remain DEFERRED.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("choice_reference.py")
_spec = importlib.util.spec_from_file_location("_p11_choice_reference", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV45 = MappingProxyType(dict(_helper.DEFAULT_IV45))


@_helper.guarded
def derive_iv45(state):
    """Return the ordered raw/active distribution, greedy choice and full trace."""
    return _helper.compute_choice(state)


def source_self_check():
    """DEFERRED wrapper-only checks; never invokes another file's self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    state = dict(DEFAULT_IV45)
    result = derive_iv45(state)
    assert list(result) == ["status", "outputs", "steps", "tensors"]
    summary = ["nextID", "nextProbability", "classCount", "logsumexp", "nextRow", "max", "denominator", "logS", "rawLogitCount"]
    assert list(result["outputs"]) == summary + [f"{step['id']}_{key}" for step in result["steps"] for key in step["outputs"]]
    assert result["outputs"]["nextID"] == 97 and result["outputs"]["classCount"] == 3
    assert [step["id"] for step in result["steps"]] == ["setup", "choice_max", "choice_exp_0", "choice_exp_1", "choice_exp_2",
                                                       "choice_normalize", "choice_probability_0", "choice_probability_1", "choice_probability_2", "choice_argmax", "finish"]
    assert [record["id"] for record in result["tensors"]] == ["RawZ", "ClassIDs", "Z", "Shifted", "Terms", "Denominator", "LogS", "LSE", "P", "NextRow", "NextID", "NextProbability"]
    assert all(list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"] for step in result["steps"])
    assert all(list(record) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"] for record in result["tensors"])
    tensors = {record["id"]: record for record in result["tensors"]}
    assert tensors["RawZ"]["values"] == [1, 0, 0, 0, 0] and tensors["ClassIDs"]["values"] == [97, 98, 512]
    assert tensors["P"]["shape"] == [3]
    assert all(record["dtype"] == ("int32" if record["id"] in ("ClassIDs", "NextRow", "NextID") else "float64") for record in result["tensors"])
    assert all(record["precision"] == (0 if record["dtype"] == "int32" else 8) for record in result["tensors"])
    inactive = derive_iv45({**state, "z3": 40, "z4": -40})
    assert inactive["tensors"][1:] == result["tensors"][1:] and inactive["tensors"][0]["values"] == [1, 0, 0, 40, -40]
    assert inactive["outputs"] == result["outputs"]
    tied = derive_iv45(dict(V=5, z0=0, z1=0, z2=1, z3=1, z4=0))
    assert len(tied["steps"]) == 15 and len(tied["tensors"]) == 12
    assert tied["outputs"]["nextRow"] == 2 and tied["outputs"]["nextID"] == 512
    for raw in ({}, {**state, "extra": 0}, [], None):
        fault = derive_iv45(raw)
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == "INVALID_INPUT"
    result["tensors"][1]["values"][0] = -1
    result["steps"][0]["inputs"].clear()
    result["outputs"].clear()
    repeated = derive_iv45(state)
    assert repeated["tensors"][1]["values"] == [97, 98, 512] and repeated["steps"][0]["inputs"]
    assert repeated["outputs"]["nextID"] == 97 and state == dict(DEFAULT_IV45)


if __name__ == "__main__":
    _helper.run(derive_iv45, DEFAULT_IV45)
