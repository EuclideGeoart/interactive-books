"""IV48: complete canonical growing-cache record, all execution deferred.

No args uses defaults; full JSON or '-' stdin replaces all27 raw fields.
--self-check invokes only this file's declared leaf, outside query fault catch.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("cache_reference.py")
_spec = importlib.util.spec_from_file_location("_p12_iv48_cache", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV48 = MappingProxyType(dict(_helper.DEFAULT_IV48))


@_helper.guarded
def derive_iv48(state):
    """Derive the full adopted IV48 record; no implicit self-checks."""
    return _helper.cache_growth(state)


def source_self_check():
    """DEFERRED complete-record/guard leaf; never calls dependency checks."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    assert list(DEFAULT_IV48) == ["text", *_helper.NUMERIC_DEFAULTS]
    state = dict(DEFAULT_IV48)
    record = derive_iv48(state)
    _helper._assert_complete_record(record, 371, 306)
    outputs, tensors = record["outputs"], {item["id"]: item for item in record["tensors"]}
    summary_names = ["observedTokens", "cacheEntries", "cachedQueryRows", "YMaxError", "cachedScoreCells", "referenceQueryRows", "referenceScoreCells", "actualHarnessRows", "retainedExact", "KMaxError", "VMaxError", "AttentionMaxError", "LogitsMaxError", "PMaxError", "classCount", "actualMerges", "B", "D", "H", "Dk", "Dv", "hiddenWidth", "byteBound", "lastNextRow", "lastNextID", "lastNextProbability"]
    assert list(outputs)[:37] == [*summary_names, *(f"tokenizer_{key}" for key in _helper._TOKENIZER_SUMMARY)]
    assert list(record["texts"]) == ["input", "decoded", "cacheRevision", "cacheTrust", "modelIdentityPolicy", "positionPolicy", "modelVocabulary", "tokenizer_corpus", "tokenizer_input", "tokenizer_corpusDecoded", "tokenizer_decoded", "tokenizer_corpusLabels", "tokenizer_corpusExpansions", "tokenizer_targetLabels", "tokenizer_targetExpansions", "tokenizer_ruleLabels", "tokenizer_ruleExpansions", "tokenizer_trainingStop"]
    assert tensors["ObservedIDs"]["values"] == [97, 98, 97]
    assert tensors["GrowthQueryRows"]["values"] == [1, 1, 1]
    assert tensors["GrowthKeyCounts"]["values"] == [1, 2, 3]
    assert tensors["GrowthRetainedExact"]["values"] == [1, 1, 1]
    assert outputs["actualHarnessRows"] == 6 and outputs["cachedScoreCells"] == 6 and outputs["referenceScoreCells"] == 9
    assert outputs["lastNextID"] == 97 and outputs["classCount"] == 3
    assert record["texts"]["decoded"] == "aba"
    assert sum(item["id"].startswith("reference_") for item in record["tensors"]) == 57
    assert sum(step["id"].startswith("reference_") for step in record["steps"]) == 169
    for t, count in enumerate((63, 67, 67)):
        stem = f"growth{t}_"
        assert sum(item["id"].startswith(stem) for item in record["tensors"]) == count
        assert sum(step["id"].startswith(stem) for step in record["steps"]) == 55 + t
        assert tensors[f"{stem}AbsoluteQueryPosition"]["values"] == [t]
        assert tensors[f"{stem}ChoiceP"]["shape"] == [3]
        assert tensors[f"{stem}Logits"]["shape"] == [1, 3]
        assert tensors[f"{stem}Attentionallowed"]["values"] == [True] * (t + 1)
        if t:
            assert tensors[f"{stem}BeforeKeys"]["values"] == tensors[f"{stem}AfterKeys"]["values"][:-2]
            assert tensors[f"{stem}BeforeValues"]["values"] == tensors[f"{stem}AfterValues"]["values"][:-2]
    _helper._assert_comparisons(record, [3, 2], [3, 3])
    steps = {step["id"]: step for step in record["steps"]}
    assert list(steps["growth1_append"]["inputs"]) == ["N", "newID", "newK0", "newK1", "newV0", "newV1", "beforeID0", "beforePosition0", "beforeK0", "beforeK1", "beforeV0", "beforeV1"]
    assert list(steps["compare_K"]["inputs"])[:4] == ["count", "initialMaximum", "cached0", "full0"]
    assert list(steps["compare_K"]["outputs"])[:3] == ["delta0", "absolute0", "runningMax0"]
    assert steps["growth2_row"]["inputs"]["allowed2"] == 1
    assert steps["growth2_input_0"]["label"] == "growth2: Gather only new observed ID97 at absolute position 2"
    assert steps["reference_input_0"]["label"] == "reference: Gather observed token at position 0"
    for text, merges, ids in (("a", 0, [97]), ("aaa", 0, [97, 97, 97]), ("ab", 1, [256]), ("abab", 2, [257])):
        other = derive_iv48({**state, "text": text, "merges": merges})
        assert _helper._tensor_values(other, "ObservedIDs") == ids
        assert len(other["steps"]) <= 439 and len(other["tensors"]) <= 325
    maximum = derive_iv48({**state, "text": "ababaa", "merges": 2})
    _helper._assert_complete_record(maximum, 431, 325)
    assert _helper._tensor_values(maximum, "ObservedIDs") == [257, 97, 97]
    for patch, code in (({"text": ""}, "UNAVAILABLE"), ({"text": "c"}, "UNAVAILABLE"),
                        ({"text": "a" * 7}, "UNSUPPORTED_SIZE"), ({"text": "aaaa"}, "UNSUPPORTED_SIZE"),
                        ({"text": "\ud800"}, "INVALID_INPUT"), ({"text": "🦊🦊"}, "UNSUPPORTED_SIZE"),
                        ({"text": "\ud800", "b4": float("nan")}, "NONFINITE"), ({"text": [], "b4": float("nan")}, "INVALID_INPUT"),
                        ({"text": "a" * 6 + "\ud800"}, "UNSUPPORTED_SIZE"), ({"text": "é" * 4}, "UNSUPPORTED_SIZE"),
                        ({"text": "é"}, "UNAVAILABLE"), ({"text": "a", "u04": True}, "NONFINITE"), ({"text": "a", "e40": 3}, "INVALID_INPUT")):
        fault = derive_iv48({**state, **patch})
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == code
    assert derive_iv48({})["code"] == derive_iv48({**state, "extra": 0})["code"] == "INVALID_INPUT"
    record["tensors"][0]["values"].clear()
    record["texts"]["modelVocabulary"].clear()
    record["steps"][0]["inputs"].clear()
    assert derive_iv48(state)["texts"]["modelVocabulary"] == list(_helper._MODEL_VOCABULARY)
    assert derive_iv48(state)["tensors"][0]["values"] and state == dict(DEFAULT_IV48)


if __name__ == "__main__":
    _helper.run(derive_iv48, DEFAULT_IV48, source_self_check)
