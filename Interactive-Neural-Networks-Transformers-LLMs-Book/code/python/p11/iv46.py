"""IV46 canonical full ordered sampler record.

Keep sampling_reference.py and readonly choice_reference.py adjacent. Default,
complete replacement JSON and '-' stdin use the guarded derive, without checks.
No source in this packet has been imported, executed or runtime-validated.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("sampling_reference.py")
_spec = importlib.util.spec_from_file_location("_p11_sampling_reference", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV46 = MappingProxyType(dict(_helper.DEFAULT_IV46))


@_helper._choice.guarded
def derive_iv46(state):
    """Return the complete ordered sampler record; never repair partial state."""
    return _helper.compute_sampling(state)


def source_self_check():
    """DEFERRED wrapper-only leaf assertions; invokes no other self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    state = dict(DEFAULT_IV46)
    result = derive_iv46(state)
    assert list(result) == ["status", "outputs", "steps", "tensors"]
    assert list(result["outputs"])[:4] == ["sampledID", "sampledProbability", "candidateCount", "nextSeed"]
    assert result["outputs"]["sampledID"] == 97 and result["outputs"]["nextSeed"] == 1013904223
    assert len(DEFAULT_IV46) == 10
    assert len(result["steps"]) == 21 and len(result["tensors"]) == 40
    assert list(result["outputs"])[26:] == [f"{step['id']}_{key}" for step in result["steps"] for key in step["outputs"]]
    assert all(list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"] for step in result["steps"])
    for raw in ({}, None, [], {**state, "extra": 0}):
        rejected = derive_iv46(raw)
        assert list(rejected) == ["status", "code", "reason"] and rejected["code"] == "INVALID_INPUT"
    assert derive_iv46({**state, "z4": True})["code"] == "NONFINITE"
    assert derive_iv46({**state, "temperature": 0})["code"] == "INVALID_INPUT"
    result["outputs"].clear()
    result["tensors"][0]["values"][0] = -1
    repeated = derive_iv46(state)
    assert repeated["outputs"]["sampledID"] == 97 and state == dict(DEFAULT_IV46)
    assert repeated["tensors"][0]["values"] == [1, 0, 0, 0, 0]


if __name__ == "__main__":
    _helper._choice.run(derive_iv46, DEFAULT_IV46)
