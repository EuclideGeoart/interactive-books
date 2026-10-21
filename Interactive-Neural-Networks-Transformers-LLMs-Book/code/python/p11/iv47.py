"""IV47 canonical full ordered generation record.

Preserve the disclosed eleven-file relative closure. No-argument default,
complete replacement JSON and '-' stdin never invoke any self-check.
All checks and execution remain UNRUN under the hard resource hold.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("generation_reference.py")
_spec = importlib.util.spec_from_file_location("_p11_generation_reference", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV47 = MappingProxyType(dict(_helper.DEFAULT_IV47))


@_helper.guarded
def derive_iv47(state):
    """Return the full actual bounded-generation record, including real texts."""
    return _helper.generation_record(state)


def source_self_check():
    """DEFERRED wrapper-only leaf assertions; invokes no other self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    state = dict(DEFAULT_IV47)
    result = derive_iv47(state)
    assert list(result) == ["status", "outputs", "steps", "tensors", "texts"]
    assert list(result["outputs"])[:4] == ["generatedTokens", "modelCalls", "workTokens", "finalSeed"]
    assert [result["outputs"][key] for key in ("generatedTokens", "modelCalls", "workTokens", "finalSeed")] == [2, 2, 3, 1196435762]
    assert result["texts"]["decoded"] == "aaa"
    assert len(DEFAULT_IV47) == 33
    for raw in ({}, None, [], {**state, "extra": 0}):
        rejected = derive_iv47(raw)
        assert list(rejected) == ["status", "code", "reason"] and rejected["code"] == "INVALID_INPUT"
    assert derive_iv47({**state, "strategy": 0, "seed": True})["code"] == "NONFINITE"
    assert derive_iv47({**state, "text": "\ud800", "maxNew": 0})["code"] == "INVALID_INPUT"
    result["outputs"].clear()
    result["texts"]["decoded"] = "changed"
    repeated = derive_iv47(state)
    assert repeated["texts"]["decoded"] == "aaa" and state == dict(DEFAULT_IV47)


if __name__ == "__main__":
    _helper._tiny.run(derive_iv47, DEFAULT_IV47)
