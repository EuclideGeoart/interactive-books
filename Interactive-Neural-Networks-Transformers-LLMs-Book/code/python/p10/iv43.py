"""IV43 — End-to-End Tiny Language-Model Objective, canonical NumPy wrapper.

Given the first actual learned BPE piece, score every continuation through EOS.
The explicit dependency closure is tiny_reference.py plus the unchanged p09
bpe/token, p06 head and p07 component/FFN sources. Copy the relative directory
structure when running from another location. All loaders use __file__.

The five-row E[5,2] and five-column raw U[2,5] are hand-set, editable parameters.
A full causal decoder computes features; analytic derivatives cover the full raw
readout U/bias shapes at FIXED features (inactive columns have zero dependency).
No parameter update or learned capability is claimed. Different tokenizers define different conditional events and PPL units.
Source-authored under the FluxGeo hold; all execution/validation is DEFERRED.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType

_spec = importlib.util.spec_from_file_location(
    "_p10_tiny_reference", Path(__file__).resolve().with_name("tiny_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent canonical tiny_reference.py.")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
DEFAULT_IV43 = MappingProxyType(dict(_helper.DEFAULT_IV43))


@_helper.guarded
def derive_iv43(state):
    """Compute the real tiny decoder, conditional objective and readout gradients."""
    return _helper.derive43(state)


def source_self_check():
    """DEFERRED explicit wrapper check; never invoked by import or CLI query.

    Future V5 separately calls tiny_reference.source_self_check and the old
    BPE helper check once each; this wrapper does not silently call either.
    """
    assert __debug__, "Deferred checks require assertions enabled."
    s = dict(DEFAULT_IV43)
    result = derive_iv43(s)
    assert list(result) == ["status", "outputs", "steps", "tensors", "texts"]
    summary_names = ["validCount", "lossSum", "meanNLL", "perplexity", "classCount", "actualMerges", "contextLength",
                     "B", "D", "H", "Dk", "Dv", "hiddenWidth", "byteBound", "nextRow", "nextID", "nextProbability",
                     "tokenizer_corpusBytes", "tokenizer_byteCount", "tokenizer_actualMerges", "tokenizer_tokenCount",
                     "tokenizer_requestedMerges", "tokenizer_corpusTokens", "tokenizer_eos", "tokenizer_byteBound",
                     "tokenizer_vocabularyItems", "tokenizer_corpusEqual", "tokenizer_equal"]
    assert list(result["outputs"])[:28] == summary_names
    assert list(result["outputs"])[28:] == [f"{step['id']}_{key}" for step in result["steps"] for key in step["outputs"]]
    assert len(result["steps"]) == 159 and len(result["tensors"]) == 85
    assert result["outputs"]["byteBound"] == 6 and result["outputs"]["tokenizer_byteBound"] == 24
    token_setup = next(step for step in result["steps"] if step["id"] == "tokenizer_setup")
    assert token_setup["outputs"]["mergeBound"] == 4
    for step in result["steps"]:
        assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
        assert all(step[key] for key in ("label", "equation", "explanation"))
        assert all(type(value) in (int, float) and math.isfinite(value) for fields in (step["inputs"], step["outputs"]) for value in fields.values())
    contraction = next(step for step in result["steps"] if step["id"] == "readout_gradient_0_0")
    assert list(contraction["outputs"]) == ["product0", "running0", "product1", "running1", "gradient"]
    for identifier, shape in (("E", [5, 2]), ("U", [2, 5]), ("Bias", [5]), ("dU", [2, 5]), ("db", [5])):
        assert next(t for t in result["tensors"] if t["id"] == identifier)["shape"] == shape
    raw_du = next(t for t in result["tensors"] if t["id"] == "dU")["values"]
    raw_db = next(t for t in result["tensors"] if t["id"] == "db")["values"]
    assert [raw_du[i] for i in (3, 4, 8, 9)] == [0, 0, 0, 0] and raw_db[3:] == [0, 0]
    assert list(result["texts"]) == ["input", "decoded", "objective", "gradientScope", "modelVocabulary",
                                     "tokenizer_corpus", "tokenizer_input", "tokenizer_corpusDecoded", "tokenizer_decoded",
                                     "tokenizer_corpusLabels", "tokenizer_corpusExpansions", "tokenizer_targetLabels", "tokenizer_targetExpansions",
                                     "tokenizer_ruleLabels", "tokenizer_ruleExpansions", "tokenizer_trainingStop"]
    assert result["outputs"]["validCount"] == 2
    assert result["texts"]["input"] == "ab"
    # Exact-real transfer anchors, compared as approximations after libm rounding.
    for text, merges, expected in (("ab", 1, 2 * math.exp(0.5) + 2), ("abab", 2, 2 * math.e + 3)):
        transfer = derive_iv43({**s, "text": text, "merges": merges})
        assert transfer["outputs"]["validCount"] == 1
        assert len(transfer["tensors"]) == (96 if merges == 1 else 104)
        assert math.isclose(transfer["outputs"]["perplexity"], expected, rel_tol=1e-12)
        assert math.isclose(transfer["outputs"]["meanNLL"], math.log(expected), rel_tol=1e-12)
    single = derive_iv43({**s, "text": "a"})
    assert single["outputs"]["validCount"] == 1 and single["outputs"]["classCount"] == 3
    zero = {key: 0 for key in s if key.startswith("e")}
    uniform = derive_iv43({**s, **zero})
    assert math.isclose(uniform["outputs"]["perplexity"], 3, rel_tol=1e-12)
    assert all(value == 0 for value in next(t for t in uniform["tensors"] if t["id"] == "dU")["values"])
    unused = derive_iv43({**s, "e20": 2, "e21": -2, "u04": 2, "u14": -2, "b4": 4})
    for key in ("validCount", "lossSum", "meanNLL", "perplexity"):
        assert unused["outputs"][key] == result["outputs"][key]
    for patch, code in (({"text": ""}, "UNAVAILABLE"), ({"text": "c"}, "UNAVAILABLE"),
                        ({"text": "a" * 7}, "UNSUPPORTED_SIZE"), ({"text": "\ud800"}, "INVALID_INPUT"),
                        ({"text": "ababab"}, "UNSUPPORTED_SIZE"), ({"e40": 3}, "INVALID_INPUT"),
                        ({"u04": True}, "NONFINITE"), ({"b4": 10**1000}, "NONFINITE"),
                        ({"text": "\ud800", "b4": float("inf")}, "NONFINITE"),
                        ({"text": [], "merges": float("nan")}, "INVALID_INPUT")):
        fault = derive_iv43({**s, **patch})
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == code
    assert derive_iv43({})["code"] == "INVALID_INPUT"
    assert derive_iv43({**s, "extra": 0})["code"] == "INVALID_INPUT"
    # Saved outputs are ordinary detached JSON; mutating them cannot alter defaults.
    result["outputs"]["meanNLL"] = -1
    result["steps"][0]["outputs"].clear()
    result["tensors"][0]["values"][0] = -1
    assert derive_iv43(s)["outputs"]["meanNLL"] >= 0
    assert s == dict(DEFAULT_IV43)


if __name__ == "__main__":
    _helper.run(derive_iv43, DEFAULT_IV43)
