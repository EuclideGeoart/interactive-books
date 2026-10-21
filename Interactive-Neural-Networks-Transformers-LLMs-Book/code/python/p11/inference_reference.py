"""IV44 canonical NumPy mechanics, source-authored under the resource hold.

Reuse the actual IV39 tokenizer and IV43 observed-ID forward, without any
objective/gradient call. One externally supplied ID is appended without
retokenization. EOS is a logical stop; otherwise recompute the entire prefix.
The full chapter record follows the owner-adopted ordered A inventory.
All execution and self-checks remain DEFERRED.
"""
import importlib.util
import json
from pathlib import Path
from types import MappingProxyType
from functools import wraps
import numpy as np

_ROOT = Path(__file__).resolve().parent.parent


def _load(name, path):
    """Load exactly the disclosed file, independently of cwd and sys.path."""
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load canonical dependency: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_tiny = _load("_iv44_tiny_reference", _ROOT / "p10" / "tiny_reference.py")
_iv39 = _load("_iv44_iv39", _ROOT / "p09" / "iv39.py")
_bpe = _iv39._bpe
_token = _bpe._token
NumericalFault = _tiny.NumericalFault
# IV39 and tiny load distinct instances of the same readonly codec source.
_DEPENDENCY_FAULTS = (*_tiny._DEPENDENCY_FAULTS, _bpe.NumericalFault)
ALL_IDS = _tiny.ALL_IDS
NUMERIC_DEFAULTS = _tiny.NUMERIC_DEFAULTS
DEFAULT_IV44 = MappingProxyType(dict(text="ab", **NUMERIC_DEFAULTS, nextID=97))


def guarded(derive):
    @wraps(derive)
    def call(state):
        try:
            return derive(state)
        except _DEPENDENCY_FAULTS as error:
            return dict(status="unavailable", code=error.code, reason=str(error))
        except (OverflowError, FloatingPointError) as error:
            return dict(status="unavailable", code="NONFINITE", reason=str(error))
    return call


def inference_state(state):
    """Exact own fields; string type, all26 numeric fields, then nextID."""
    _tiny._object(state, DEFAULT_IV44, "state")
    if type(state["text"]) is not str:
        raise NumericalFault("INVALID_INPUT", "text must be an actual string, without coercion.")
    numeric = _tiny.numeric_parameters({key: state[key] for key in NUMERIC_DEFAULTS})
    next_id = _tiny.finite(state["nextID"], "nextID")
    if not next_id.is_integer() or next_id not in ALL_IDS[:3 + numeric["merges"]]:
        raise NumericalFault("INVALID_INPUT", "nextID must be an active public model ID.")
    return dict(text=state["text"], numeric=numeric, nextID=int(next_id))


def prompt_bpe(text, merges):
    """Validate the outer boundary, then tokenize ONCE using actual IV39.

    No native codec or guessed segmentation supplies the answer. The precheck
    uses the existing manual encoder solely for strict Unicode/byte validation;
    IV39 alone supplies the saved tokenization and every displayed BPE record.
    """
    if type(text) is not str:
        raise NumericalFault("INVALID_INPUT", "text must be an actual string, without coercion.")
    merges = _tiny.finite(merges, "merges")
    if not merges.is_integer() or not 0 <= merges <= 2:
        raise NumericalFault("INVALID_INPUT", "merges must be an integer from 0 to 2.")
    merges = int(merges)
    if _token.utf16_length(text) > 6:
        raise NumericalFault("UNSUPPORTED_SIZE", "text: more than 6 UTF-16 units exceeds the 6-byte input bound.")
    encoded = _token.utf8_encode(text)
    if len(encoded["bytes"]) > 6:
        raise NumericalFault("UNSUPPORTED_SIZE", "text: the actual UTF-8 encoding exceeds 6 bytes.")
    if any(character not in "ab" for character in text):
        raise NumericalFault("UNAVAILABLE", "This toy model supports only raw a and b letters, without normalization or truncation.")
    if not text:
        raise NumericalFault("UNAVAILABLE", "Empty text has no observed prompt token.")
    result = _iv39.derive_iv39(dict(corpus="abab", text=text, merges=merges, eos=0))
    if result["status"] != "defined":
        raise NumericalFault(result["code"], result["reason"])
    ids = np.array(next(t["values"] for t in result["tensors"] if t["id"] == "TargetIDs"), dtype=np.int32)
    if len(ids) > 2:
        raise NumericalFault("UNSUPPORTED_SIZE", "The actual BPE prompt exceeds 2 tokens; change text or merges explicitly.")
    return result, ids


def _tokenizer_rules(tokenized):
    """Rebuild only actual saved IV39 rules, including their actual byte arrays."""
    tensors = {record["id"]: record for record in tokenized["tensors"]}
    if "RuleIDs" not in tensors:
        return []
    ids = tensors["RuleIDs"]["values"]
    left, right = tensors["RuleLeft"]["values"], tensors["RuleRight"]["values"]
    rules = [dict(id=identifier, left=left[rank], right=right[rank],
                  bytes=np.array(tensors[f"Rule{identifier}Bytes"]["values"], dtype=np.int32))
             for rank, identifier in enumerate(ids)]
    _bpe.rule_table(rules)
    return rules


def _tensor_values(forward, identifier):
    return next(record["values"] for record in forward["tensors"] if record["id"] == identifier)


def _compare_prefix(prefill, decode, trace, tensors):
    """Save complete prior-row operands and computed differences in family order."""
    N, V = prefill["T"], prefill["V"]
    if decode["T"] != N + 1 or decode["V"] != V or decode["inputIDs"][:N] != prefill["inputIDs"]:
        raise NumericalFault("SHAPE_MISMATCH", "Prefix comparison requires the same model classes and an extended observed prefix.")
    maxima = {}
    for identifier, width in (("Y", 2), ("Logits", V), ("P", V)):
        before = np.array(_tensor_values(prefill, identifier), dtype=np.float64).reshape(N, width)
        after = np.array(_tensor_values(decode, identifier), dtype=np.float64).reshape(N + 1, width)[:N].copy()
        differences = np.empty((N, width), dtype=np.float64)
        maximum = 0.0
        for t in range(N):
            inputs, outputs = dict(t=t), {}
            for c in range(width):
                previous, current = float(before[t, c]), float(after[t, c])
                inputs[f"before{c}"], inputs[f"after{c}"] = previous, current
                difference = _tiny.finite(abs(_tiny.finite(current - previous, "prefix subtraction")), "prefix absolute difference")
                differences[t, c] = difference
                outputs[f"difference{c}"] = difference
                maximum = max(maximum, difference)
                outputs[f"runningMax{c}"] = maximum
            outputs["maxDifference"] = maximum
            trace.add(f"compare_{identifier}_{t}", f"Compare saved prior {identifier} row {t}",
                      "difference_c=abs(after_c-before_c); runningMax=max(previous,difference_c)",
                      "Both operands come from actual saved calls with identical prior IDs, parameters and absolute positions. Differences are computed, never forced to zero. Signed zeros compare equivalently; future masked raw scores need not match.",
                      inputs, outputs)
        maxima[f"prefix{identifier}MaxDiff"] = maximum
        axes = ["PriorPosition", "D" if identifier == "Y" else "Class"]
        tensors.extend([
            _tiny._float_tensor(f"Prefix{identifier}Before", [N, width], axes, before,
                                "Actual complete prefill rows copied from the saved forward tensor."),
            _tiny._float_tensor(f"Prefix{identifier}After", [N, width], axes, after,
                                "Actual first N rows copied from the extended-prefix forward tensor."),
            _tiny._float_tensor(f"Prefix{identifier}AbsDiff", [N, width], axes, differences,
                                "Computed abs(after-before) for every prior-row coordinate; no synthetic zero fill."),
        ])
    return maxima


def prefill_and_decode(state):
    """Full ordered IV44 record: actual BPE, uncached forwards and strict inverse.

    IDs/positions/bytes use real int32 arrays; comparisons and the reused neural
    arithmetic use float64 arrays. Returned JSON data is detached from all state.
    EOS contributes logical control only, with no second forward or comparison.
    """
    s = inference_state(state)
    numeric, next_id = s["numeric"], s["nextID"]
    prompt, prompt_ids = prompt_bpe(s["text"], numeric["merges"])
    N, V = len(prompt_ids), 3 + numeric["merges"]
    stopped = int(next_id == 512)
    result_ids = np.concatenate((prompt_ids, np.array([next_id], dtype=np.int32)))
    trace = _tiny.tiny_trace()
    trace.add("setup", "Validate the complete input before interpreting prompt text", "outer bytes<=6; actual prompt tokens N in {1,2}; nextID is externally supplied",
              "All raw fields validate, including inactive and EOS parameters. The prompt is tokenized once with EOS off. No probability of the external choice is asserted.",
              {**numeric, "nextID": next_id}, dict(utf16Units=_token.utf16_length(s["text"]), byteBound=6, promptTokenBound=2))
    for step in prompt["steps"]:
        trace.add(f"tokenizer_{step['id']}", step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    trace.add("class_map", "Keep public token IDs distinct from model storage rows", "V=3+merges; active classIDs=prefix([97,98,512,256,257],V)",
              "The same real learned rules supply the prompt and final reverse decoder. Public ID512 does not allocate 513 embeddings.",
              dict(actualMerges=prompt["outputs"]["actualMerges"], vocabularyItems=prompt["outputs"]["vocabularyItems"]), dict(classCount=V))
    tensors = [{**record, "id": f"Tokenizer{record['id']}", "provenance": f"Prompt BPE with EOS off. {record['provenance']}"}
               for record in prompt["tensors"]]

    def call(phase, ids):
        saved = _tiny.tiny_trace()
        forward = _tiny.forward_tiny(numeric, ids, saved)
        for step in saved.steps:
            trace.add(f"{phase.lower()}_{step['id']}", f"{phase}: {step['label']}", step["equation"],
                      f"{phase} uncached inference call. Reused generic forward arithmetic; no target, loss, gradient or cache operation is called here. Kernel explanation: {step['explanation']}",
                      step["inputs"], step["outputs"])
        tensors.extend({**record, "id": f"{phase}{record['id']}",
                        "provenance": f"{phase} full-prefix inference, absolute positions 0..{len(ids) - 1}; inherited kernel provenance: {record['provenance']}"}
                       for record in forward["tensors"])
        return forward

    prefill = call("Prefill", prompt_ids)
    before = prefill["rows"][N - 1]
    trace.add("append", "Append exactly the externally selected public ID", "ResultIDs=PromptIDs followed by nextID; logicalResultTokenCount=N+1",
              "Appending a piece preserves the ID stream even if retokenizing its decoded characters would merge across this boundary.",
              dict(promptTokens=N, nextID=next_id), dict(logicalResultTokenCount=len(result_ids)))
    decode_executed = 1 - stopped
    decode_work = 0 if stopped else N + 1
    trace.add("stop_decision", "Apply the declared terminal EOS policy", "nextID=512 => stop; otherwise recompute the full extended prefix",
              "A stopping EOS enters the logical result only. It triggers no second neural call or EOS embedding gather. A non-EOS call consumes one novel ID but recomputes N+1 rows; no K/V cache is implemented.",
              dict(nextID=next_id, EOS=512, promptTokens=N),
              dict(stoppedEOS=stopped, decodeExecuted=decode_executed, newTokensConsumed=decode_executed,
                   decodeWorkTokens=decode_work, newPosition=N, cacheUsed=0, cacheEntries=0))
    prediction, comparisons = {}, {}
    if not stopped:
        decode = call("Decode", result_ids)
        last = decode["rows"][N]
        prediction = dict(decodeNextRow=last["nextRow"], decodeNextID=last["nextID"], decodeNextProbability=last["nextProbability"])
        comparisons = _compare_prefix(prefill, decode, trace, tensors)
        tensors.append(_token.tensor("DecodePositions", "Position", np.arange(N + 1, dtype=np.int32),
                                     "Actual absolute positions consumed by the uncached extended-prefix call."))
    reverse = _token.TokenTrace()
    reconstructed = _bpe.decode_bpe_ids(result_ids, _tokenizer_rules(prompt), stopped, "result", reverse)
    result_bytes = reconstructed["bytes"]
    if len(result_bytes) > 10:
        raise NumericalFault("UNSUPPORTED_SIZE", "Result expansions exceed the declared 10-byte bound.")
    for step in reverse.steps:
        trace.add(step["id"], step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    tensors.extend([
        _token.tensor("PromptIDs", "PromptPosition", prompt_ids, "Actual EOS-off BPE prompt, tokenized once."),
        _token.tensor("ResultIDs", "LogicalPosition", result_ids, "Prompt IDs plus exactly the externally supplied ID; a final EOS is logical control only."),
        _token.tensor("PrefillPositions", "Position", np.arange(N, dtype=np.int32), "Actual absolute positions processed by prefill."),
        _token.tensor("ResultBytes", "Bytes", result_bytes, "Actual strict reverse-decoder expansion bytes; a stopping EOS emits none."),
    ])
    trace.add("finish", "Keep novel input, total work and actual reconstruction distinct", "prefillWorkTokens=N; decodeWorkTokens=stoppedEOS?0:N+1; newTokensConsumed=stoppedEOS?0:1",
              "This is a bounded uncached inference walkthrough with hand-set parameters. All probabilities belong to actual model calls; the supplied nextID is not claimed as a model prediction.",
              dict(promptTokens=N, nextID=next_id, stoppedEOS=stopped),
              dict(promptTokens=N, newTokensConsumed=decode_executed, prefillWorkTokens=N, decodeWorkTokens=decode_work, resultByteCount=len(result_bytes)))
    summary = dict(promptTokens=N, newTokensConsumed=decode_executed, prefillWorkTokens=N, decodeWorkTokens=decode_work,
                   nextID=next_id, logicalResultTokenCount=len(result_ids), newPosition=N, decodeExecuted=decode_executed,
                   stoppedEOS=stopped, cacheUsed=0, cacheEntries=0, prefillScoreCells=N * N,
                   decodeScoreCells=0 if stopped else (N + 1) * (N + 1), classCount=V, actualMerges=numeric["merges"],
                   B=1, D=2, H=1, Dk=2, Dv=2, hiddenWidth=3, byteBound=6,
                   prefillNextRow=before["nextRow"], prefillNextID=before["nextID"], prefillNextProbability=before["nextProbability"],
                   **prediction, **comparisons, resultByteCount=len(result_bytes))
    tokenizer_names = ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens",
                       "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal")
    summary.update({f"tokenizer_{key}": prompt["outputs"][key] for key in tokenizer_names})
    result = trace.result(summary, tensors)
    result["texts"] = dict(input=s["text"], decoded=reconstructed["decoded"],
                           nextIDSource="Externally selected observed/chosen ID; not asserted to be the model prediction.",
                           stopPolicy="EOS512 is a terminal logical marker: no second forward call and no EOS embedding gather.",
                           cachePolicy="No K/V reuse; a non-EOS call recomputes all N+1 rows at absolute positions 0..N.",
                           modelVocabulary=["0: a / ID97", "1: b / ID98", "2: EOS / ID512", "3: ab / ID256 (merges>=1)", "4: abab / ID257 (merges=2)"],
                           **{f"tokenizer_{key}": value for key, value in prompt["texts"].items()})
    return json.loads(json.dumps(result, allow_nan=False, ensure_ascii=False))


def source_self_check():
    """DEFERRED helper assertions; does NOT call any other file's self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_tiny.__file__).resolve() == _ROOT / "p10" / "tiny_reference.py"
    assert Path(_iv39.__file__).resolve() == _ROOT / "p09" / "iv39.py"
    assert Path(_bpe.__file__).resolve() == _ROOT / "p09" / "bpe_reference.py"
    assert Path(_token.__file__).resolve() == _ROOT / "p09" / "token_reference.py"
    assert _tiny._ffn.NumericalFault is _tiny._component.NumericalFault
    assert _tiny._ffn.tensor is _tiny._component.tensor
    assert list(DEFAULT_IV44) == ["text", *NUMERIC_DEFAULTS, "nextID"] and len(DEFAULT_IV44) == 28
    state = dict(DEFAULT_IV44)
    result = prefill_and_decode(state)
    tensors = {record["id"]: record for record in result["tensors"]}
    assert tensors["PromptIDs"]["values"] == [97, 98] and tensors["ResultIDs"]["values"] == [97, 98, 97]
    assert result["texts"]["decoded"] == "aba" and tensors["ResultBytes"]["values"] == [97, 98, 97]
    assert tensors["PrefillPositions"]["values"] == [0, 1] and tensors["DecodePositions"]["values"] == [0, 1, 2]
    assert result["outputs"]["prefillNextID"] == 98 and result["outputs"]["decodeNextID"] == 97
    for identifier in ("Y", "Logits", "P"):
        assert result["outputs"][f"prefix{identifier}MaxDiff"] == 0
        assert all(value == 0 for value in tensors[f"Prefix{identifier}AbsDiff"]["values"])
        assert tensors[f"Prefix{identifier}Before"]["values"] == tensors[f"Prefix{identifier}After"]["values"]
    stopped = prefill_and_decode({**state, "nextID": 512})
    assert stopped["texts"]["decoded"] == "ab"
    assert stopped["outputs"]["newTokensConsumed"] == stopped["outputs"]["decodeWorkTokens"] == 0
    assert not any(record["id"].startswith(("Decode", "Prefix")) for record in stopped["tensors"])
    assert not any(step["id"].startswith(("decode_", "compare_")) for step in stopped["steps"])
    fixed = prefill_and_decode({**state, "merges": 2, "nextID": 256})
    fixed_tensors = {record["id"]: record for record in fixed["tensors"]}
    assert fixed_tensors["PromptIDs"]["values"] == [256] and fixed_tensors["ResultIDs"]["values"] == [256, 256]
    assert fixed["texts"]["decoded"] == "abab"
    # Retokenizing is shown only as a counterexample in this explicit future check.
    fresh, ids = prompt_bpe("abab", 2)
    assert ids.dtype == np.dtype(np.int32) and ids.tolist() == [257]
    assert fresh["texts"]["decoded"] == fixed["texts"]["decoded"]
    for patch, code in (({"text": ""}, "UNAVAILABLE"), ({"text": "c"}, "UNAVAILABLE"),
                        ({"text": "a" * 7}, "UNSUPPORTED_SIZE"), ({"text": "\ud800"}, "INVALID_INPUT"),
                        ({"text": "ababab"}, "UNSUPPORTED_SIZE"), ({"text": "🦊🦊"}, "UNSUPPORTED_SIZE"),
                        ({"nextID": 256}, "INVALID_INPUT"), ({"nextID": True}, "NONFINITE"),
                        ({"text": "\ud800", "nextID": float("inf")}, "NONFINITE"),
                        ({"text": [], "merges": float("nan")}, "INVALID_INPUT"),
                        ({"nextID": 512, "e40": 3}, "INVALID_INPUT"),
                        ({"nextID": 512, "b4": float("nan")}, "NONFINITE")):
        fault = guarded(prefill_and_decode)({**state, **patch})
        assert list(fault) == ["status", "code", "reason"] and fault["code"] == code
    for text, merges, code in (("ab", 3, "INVALID_INPUT"), ("ab", 4, "INVALID_INPUT"),
                               ("\ud800", float("nan"), "NONFINITE"),
                               ("a" * 7, float("nan"), "NONFINITE"),
                               ([], float("nan"), "INVALID_INPUT")):
        try:
            prompt_bpe(text, merges)
        except _DEPENDENCY_FAULTS as error:
            assert error.code == code
        else:
            raise AssertionError("Invalid prompt helper boundary was accepted")
    class Hostile(dict):
        def __getitem__(self, key):
            raise AssertionError("Custom indexing must not be read")
    assert guarded(prefill_and_decode)(Hostile(state))["code"] == "INVALID_INPUT"
    result["tensors"][0]["values"][0] = -1
    result["steps"][0]["outputs"].clear()
    result["texts"]["modelVocabulary"].clear()
    repeated = prefill_and_decode(state)
    assert repeated["tensors"][0]["values"][0] != -1 and repeated["steps"][0]["outputs"]
    assert len(repeated["texts"]["modelVocabulary"]) == 5 and state == dict(DEFAULT_IV44)


def run(derive, defaults):
    """Default / full replacement JSON argument / '-' stdin; no self-check call."""
    _tiny.run(derive, defaults)
