"""IV44 — Prefill and Single-Token Decode, full canonical chapter record.

Keep the disclosed nine-file p11/p10/p09/p06/p07 closure at its relative paths.
No args uses defaults; one complete JSON argument replaces all raw fields;
'-' reads that complete state from stdin. Every query returns the full record
or status/code/reason. All execution and declared checks remain DEFERRED.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("inference_reference.py")
_spec = importlib.util.spec_from_file_location("_p11_inference_reference", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV44 = MappingProxyType(dict(_helper.DEFAULT_IV44))


@_helper.guarded
def derive_iv44(state):
    """Return all ordered outputs, steps, tensors/provenance and strict texts."""
    return _helper.prefill_and_decode(state)


def source_self_check():
    """DEFERRED wrapper-only checks; never invokes another file's self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_helper.__file__).resolve() == _path
    state = dict(DEFAULT_IV44)
    result = derive_iv44(state)
    assert list(result) == ["status", "outputs", "steps", "tensors", "texts"]
    summary = ["promptTokens", "newTokensConsumed", "prefillWorkTokens", "decodeWorkTokens", "nextID", "logicalResultTokenCount",
               "newPosition", "decodeExecuted", "stoppedEOS", "cacheUsed", "cacheEntries", "prefillScoreCells", "decodeScoreCells",
               "classCount", "actualMerges", "B", "D", "H", "Dk", "Dv", "hiddenWidth", "byteBound", "prefillNextRow",
               "prefillNextID", "prefillNextProbability", "decodeNextRow", "decodeNextID", "decodeNextProbability",
               "prefixYMaxDiff", "prefixLogitsMaxDiff", "prefixPMaxDiff", "resultByteCount"]
    tokenizer = ["corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"]
    flat = [f"{step['id']}_{key}" for step in result["steps"] for key in step["outputs"]]
    assert list(result["outputs"]) == summary + [f"tokenizer_{key}" for key in tokenizer] + flat
    assert [result["outputs"][key] for key in summary[:4]] == [2, 1, 2, 3]
    # Manual source counts:20 prompt +112 prefill +169 decode +6 compare +6 inverse +5 outer.
    assert len(result["steps"]) == 318 and len(result["tensors"]) == 146
    assert sum(step["id"].startswith("prefill_") for step in result["steps"]) == 112
    assert sum(step["id"].startswith("decode_") for step in result["steps"]) == 169
    assert all(list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"] for step in result["steps"])
    assert all(list(record) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"] for record in result["tensors"])
    tensors = {record["id"]: record for record in result["tensors"]}
    assert len(tensors) == 146
    assert tensors["PromptIDs"]["values"] == [97, 98] and tensors["ResultIDs"]["values"] == [97, 98, 97]
    assert result["texts"]["decoded"] == "aba"
    assert list(result["texts"]) == ["input", "decoded", "nextIDSource", "stopPolicy", "cachePolicy", "modelVocabulary",
                                     "tokenizer_corpus", "tokenizer_input", "tokenizer_corpusDecoded", "tokenizer_decoded",
                                     "tokenizer_corpusLabels", "tokenizer_corpusExpansions", "tokenizer_targetLabels",
                                     "tokenizer_targetExpansions", "tokenizer_ruleLabels", "tokenizer_ruleExpansions", "tokenizer_trainingStop"]
    assert sum(record["id"].startswith("Prefill") and record["id"] != "PrefillPositions" for record in result["tensors"]) == 57
    assert sum(record["id"].startswith("Decode") and record["id"] != "DecodePositions" for record in result["tensors"]) == 57
    assert all(type(value) is bool for value in tensors["PrefillAttentionallowed"]["values"])
    assert tensors["PrefillAttentionallowed"]["dtype"] == "bool" and tensors["PrefillAttentionallowed"]["precision"] == 8
    assert tensors["ResultIDs"]["dtype"] == "int32" and tensors["ResultIDs"]["precision"] == 0
    assert tensors["DecodeLogits"]["dtype"] == "float64" and tensors["DecodeLogits"]["precision"] == 8
    stopped = derive_iv44({**state, "nextID": 512})
    assert len(stopped["steps"]) == 142 and len(stopped["tensors"]) == 79
    assert [stopped["outputs"][key] for key in summary[:4]] == [2, 0, 2, 0]
    assert stopped["texts"]["decoded"] == "ab"
    assert "decodeNextID" not in stopped["outputs"] and "prefixPMaxDiff" not in stopped["outputs"]
    assert not any(record["id"].startswith(("Decode", "Prefix")) for record in stopped["tensors"])
    for raw in ({}, {**state, "extra": 0}, [], None):
        fault = derive_iv44(raw)
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == "INVALID_INPUT"
    result["tensors"][0]["values"].clear()
    result["steps"][0]["outputs"].clear()
    result["texts"]["modelVocabulary"].clear()
    repeated = derive_iv44(state)
    assert repeated["tensors"][0]["values"] and repeated["steps"][0]["outputs"]
    assert len(repeated["texts"]["modelVocabulary"]) == 5 and state == dict(DEFAULT_IV44)


if __name__ == "__main__":
    _helper.run(derive_iv44, DEFAULT_IV44)
