"""IV49: complete canonical cached/full observed append and logical EOS.

No args uses defaults; full JSON or '-' stdin replaces all28 raw fields.
--self-check invokes only this file's declared leaf, outside query fault catch.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("cache_reference.py")
_spec = importlib.util.spec_from_file_location("_p12_iv49_cache", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV49 = MappingProxyType(dict(_helper.DEFAULT_IV49))


@_helper.guarded
def derive_iv49(state):
    """Derive the full adopted IV49 record; no implicit self-checks."""
    return _helper.cached_vs_full(state)


def source_self_check():
    """DEFERRED complete-record/EOS/guard leaf; no dependency check calls."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    assert list(DEFAULT_IV49) == ["text", *_helper.NUMERIC_DEFAULTS, "nextID"]
    state = dict(DEFAULT_IV49)
    record = derive_iv49(state)
    _helper._assert_complete_record(record, 375, 236)
    outputs = record["outputs"]
    summary_names = ["promptTokens", "cacheEntries", "cachedNewQueryRows", "comparisonAvailable", "stoppedEOS", "decodeExecuted", "nextID", "logicalResultTokens", "absoluteAppendPosition", "prefillQueryRows", "fullNewQueryRows", "actualHarnessRows", "coldCachedRows", "coldFullRows", "prefillScoreCells", "cachedScoreCells", "fullScoreCells", "actualHarnessScoreCells", "classCount", "actualMerges", "B", "D", "H", "Dk", "Dv", "hiddenWidth", "byteBound", "prefillNextRow", "prefillNextID", "prefillNextProbability"]
    conditional = ["cachedNextRow", "cachedNextID", "cachedNextProbability", "fullNextRow", "fullNextID", "fullNextProbability", "predictionsEqual", "retainedExact", "KMaxError", "VMaxError", "AttentionMaxError", "YMaxError", "LogitsMaxError", "PMaxError"]
    expected = [*summary_names, *conditional, "resultByteCount", *(f"tokenizer_{key}" for key in _helper._TOKENIZER_SUMMARY)]
    assert list(outputs)[:len(expected)] == expected
    assert list(record["texts"]) == ["input", "decoded", "nextIDSource", "stopPolicy", "cacheRevision", "cacheTrust", "modelIdentityPolicy", "comparisonPolicy", "modelVocabulary", "tokenizer_corpus", "tokenizer_input", "tokenizer_corpusDecoded", "tokenizer_decoded", "tokenizer_corpusLabels", "tokenizer_corpusExpansions", "tokenizer_targetLabels", "tokenizer_targetExpansions", "tokenizer_ruleLabels", "tokenizer_ruleExpansions", "tokenizer_trainingStop"]
    assert _helper._tensor_values(record, "ResultIDs") == [97, 98, 97]
    assert record["texts"]["decoded"] == "aba" and outputs["resultByteCount"] == 3
    assert outputs["actualHarnessRows"] == 6 and outputs["cachedNewQueryRows"] == 1 and outputs["fullNewQueryRows"] == 3
    assert outputs["coldCachedRows"] == 3 and outputs["coldFullRows"] == 5 and outputs["actualHarnessScoreCells"] == 16
    assert outputs["predictionsEqual"] == int(outputs["cachedNextID"] == outputs["fullNextID"])
    assert outputs["cachedNextID"] == 97 and outputs["nextID"] == 97
    _helper._assert_comparisons(record, [1, 2], [1, 3])
    for prefix, frames, tensors in (("prefill_", 113, 61), ("cached_", 57, 67), ("uncached_", 169, 57)):
        assert sum(step["id"].startswith(prefix) for step in record["steps"]) == frames
        assert sum(item["id"].startswith(prefix) for item in record["tensors"]) == tensors
    capture = next(step for step in record["steps"] if step["id"] == "prefill_capture")
    assert list(capture["inputs"]) == ["N", "inputID0", "inputID1", "rotatedK0", "rotatedK1", "rotatedK2", "rotatedK3", "projectedV0", "projectedV1", "projectedV2", "projectedV3"]
    assert record["steps"][-1]["label"] == "Count actual harness work and distinguish overlapping cold logical paths"
    stopped = derive_iv49({**state, "nextID": 512})
    _helper._assert_complete_record(stopped, 141, 82)
    assert _helper._tensor_values(stopped, "ResultIDs") == [97, 98, 512] and stopped["texts"]["decoded"] == "ab"
    assert stopped["outputs"]["cacheEntries"] == 2 and stopped["outputs"]["actualHarnessRows"] == 2
    assert stopped["outputs"]["cachedNewQueryRows"] == stopped["outputs"]["fullNewQueryRows"] == 0
    assert not any(key in stopped["outputs"] for key in conditional)
    eos_summary = [*summary_names, "resultByteCount", *(f"tokenizer_{key}" for key in _helper._TOKENIZER_SUMMARY)]
    assert list(stopped["outputs"])[:len(eos_summary)] == eos_summary
    assert not any(step["id"].startswith(("cached_", "uncached_", "compare_", "prediction_comparison")) for step in stopped["steps"])
    assert not any(item["id"].startswith(("cached_", "uncached_", "Compare")) for item in stopped["tensors"])
    assert any(step["id"] == "result_strip_eos" for step in stopped["steps"])
    merged = derive_iv49({**state, "merges": 2, "nextID": 256})
    assert _helper._tensor_values(merged, "ResultIDs") == [256, 256] and merged["texts"]["decoded"] == "abab"
    maximum = derive_iv49({**state, "text": "ababab", "merges": 2, "nextID": 257})
    _helper._assert_complete_record(maximum, 442, 255)
    assert _helper._tensor_values(maximum, "ResultIDs") == [257, 256, 257] and maximum["outputs"]["resultByteCount"] == 10
    max_eos = derive_iv49({**state, "text": "ababab", "merges": 2, "nextID": 512})
    _helper._assert_complete_record(max_eos, 181, 101)
    assert max_eos["outputs"]["actualHarnessRows"] == 2
    for patch, code in (({"text": "aaa"}, "UNSUPPORTED_SIZE"), ({"nextID": 256}, "INVALID_INPUT"),
                        ({"text": "\ud800", "nextID": True}, "NONFINITE"), ({"text": "\ud800", "nextID": 512}, "INVALID_INPUT"),
                        ({"nextID": 512, "e40": 3}, "INVALID_INPUT"), ({"nextID": 512, "b4": float("nan")}, "NONFINITE"),
                        ({"text": "a" * 6 + "\ud800", "nextID": 512}, "UNSUPPORTED_SIZE"), ({"text": "é" * 4, "nextID": 512}, "UNSUPPORTED_SIZE"),
                        ({"text": "é", "nextID": 512}, "UNAVAILABLE"), ({"text": [], "nextID": True}, "INVALID_INPUT"),
                        ({"text": "\ud800", "e40": 3, "nextID": True}, "INVALID_INPUT"), ({"text": "", "nextID": 256}, "INVALID_INPUT")):
        fault = derive_iv49({**state, **patch})
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == code
    assert derive_iv49({})["code"] == derive_iv49({**state, "extra": 0})["code"] == "INVALID_INPUT"
    record["tensors"][0]["values"].clear()
    record["texts"]["modelVocabulary"].clear()
    assert derive_iv49(state)["tensors"][0]["values"] and derive_iv49(state)["texts"]["modelVocabulary"]
    assert state == dict(DEFAULT_IV49)


if __name__ == "__main__":
    _helper.run(derive_iv49, DEFAULT_IV49, source_self_check)
