"""Bounded uncached IV47 generation, canonical NumPy source under the hold.

Tokenize once through actual IV39; reuse actual forward_tiny on observed IDs;
append a real sampled/greedy public ID; stop before a fourth input is processed.
Complete records follow the owner-adopted actual inventory.
"""
from functools import wraps
import importlib.util
import json
from pathlib import Path
from types import MappingProxyType
import numpy as np

_ROOT = Path(__file__).resolve().parent.parent


def _load(name, path):
    """Resolve the exact disclosed source independently of cwd and sys.path."""
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load canonical dependency: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_sampling = _load("_iv47_sampling_reference", Path(__file__).resolve().with_name("sampling_reference.py"))
_tiny = _load("_iv47_tiny_reference", _ROOT / "p10" / "tiny_reference.py")
_iv39 = _load("_iv47_iv39", _ROOT / "p09" / "iv39.py")
_bpe, _token = _iv39._bpe, _iv39._bpe._token
NumericalFault = _tiny.NumericalFault
# Tiny and IV39 load separate codec instances; sampling loads its own choice.
_DEPENDENCY_FAULTS = (*_tiny._DEPENDENCY_FAULTS, _bpe.NumericalFault, _sampling.NumericalFault)
NUMERIC_DEFAULTS = _tiny.NUMERIC_DEFAULTS
DEFAULT_IV47 = MappingProxyType(dict(text="a", **NUMERIC_DEFAULTS, strategy=1,
                                     temperature=1, topK=3, topP=1, seed=0, maxNew=2))
STOP_EOS, STOP_TOKEN_BUDGET, STOP_CONTEXT_LIMIT = 1, 2, 3
STOP_REASONS = {STOP_EOS: "EOS", STOP_TOKEN_BUDGET: "TOKEN_BUDGET", STOP_CONTEXT_LIMIT: "CONTEXT_LIMIT"}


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


def generation_state(state):
    """String type, all26 numeric fields, then all six generation controls."""
    _tiny._object(state, DEFAULT_IV47, "state")
    if type(state["text"]) is not str:
        raise NumericalFault("INVALID_INPUT", "text must be an actual string, without coercion.")
    numeric = _tiny.numeric_parameters({key: state[key] for key in NUMERIC_DEFAULTS})
    strategy = _tiny.finite(state["strategy"], "strategy")
    if not strategy.is_integer() or strategy not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "strategy must be 0 (greedy) or 1 (sampling).")
    options = _sampling.sampling_options({key: state[key] for key in _sampling.OPTION_FIELDS}, 3 + numeric["merges"])
    max_new = _tiny.finite(state["maxNew"], "maxNew")
    if not max_new.is_integer() or not 1 <= max_new <= 2:
        raise NumericalFault("INVALID_INPUT", "maxNew must be an integer from 1 to 2.")
    return dict(text=state["text"], numeric=numeric, strategy=int(strategy), **options, maxNew=int(max_new))


def generation_prompt(text, merges):
    """Actual learned EOS-off BPE with the NEW three-observed-token boundary.

    The manual encoder precheck validates Unicode/byte length only. IV39 supplies
    every saved training, encoding, rule, reconstruction and text record once.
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
    prompt = _iv39.derive_iv39(dict(corpus="abab", text=text, merges=merges, eos=0))
    if prompt["status"] != "defined":
        raise NumericalFault(prompt["code"], prompt["reason"])
    ids = np.array(next(record["values"] for record in prompt["tensors"] if record["id"] == "TargetIDs"), dtype=np.int32)
    if len(ids) > 3:
        raise NumericalFault("UNSUPPORTED_SIZE", "The actual BPE prompt exceeds 3 tokens; change text or merges explicitly.")
    return prompt, ids


def _tokenizer_rules(prompt):
    """Reconstruct only the actual learned rules saved by readonly IV39."""
    tensors = {record["id"]: record for record in prompt["tensors"]}
    if "RuleIDs" not in tensors:
        return []
    rules = [dict(id=identifier, left=tensors["RuleLeft"]["values"][rank], right=tensors["RuleRight"]["values"][rank],
                  bytes=np.array(tensors[f"Rule{identifier}Bytes"]["values"], dtype=np.int32))
             for rank, identifier in enumerate(tensors["RuleIDs"]["values"])]
    _bpe.rule_table(rules)
    return rules


def generation_record(state):
    """Complete actual bounded-generation record; NumPy computes every value.

    All57 forward tensors survive each actual call. A final emitted logical ID
    is pending, without a fabricated model row. The selected raw model P and
    optional sampling probabilities remain different, exact copied operands.
    """
    s = generation_state(state)
    numeric, strategy, V = s["numeric"], s["strategy"], 3 + s["numeric"]["merges"]
    prompt, prompt_ids = generation_prompt(s["text"], numeric["merges"])
    trace = _tiny.tiny_trace()
    trace.add("setup", "Validate every raw field, then tokenize the prompt exactly once", "strategy0 greedy or1 sampling; maxNew1..2; observed context<=3; fixed corpus abab, EOS off",
              "All 33 raw fields validate even in greedy mode. The real tokenizer, full-prefix forward kernel and strict reverse decoder retain their complete evidence.",
              {**numeric, **{key: s[key] for key in ("strategy", "temperature", "topK", "topP", "seed", "maxNew")}},
              dict(utf16Units=_token.utf16_length(s["text"]), byteBound=6, promptTokenBound=3, promptTokens=len(prompt_ids), classCount=V))
    for step in prompt["steps"]:
        trace.add(f"tokenizer_{step['id']}", step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    tensors = [{**record, "id": f"Tokenizer{record['id']}", "provenance": f"Prompt BPE with EOS off, once. {record['provenance']}"}
               for record in prompt["tensors"]]
    emitted, logical_ids, consumed_generated = [], prompt_ids.tolist(), []
    lengths, last_rows, positions, selected_rows = [], [], [], []
    model_probabilities, temperature_probabilities, sampling_probabilities = [], [], []
    work_running, score_running, call_summary = [], [], {}
    observed = prompt_ids.copy()
    seed, model_calls, work_tokens, score_cells, draws, consumed, stop_code = s["seed"], 0, 0, 0, 0, 0, 0
    for call_index in range(s["maxNew"]):
        if not 1 <= len(observed) <= 3:
            raise NumericalFault("UNSUPPORTED_SIZE", "Each actual forward requires one to three observed IDs.")
        prefix, stem = f"call{call_index}", f"Call{call_index}"
        saved = _tiny.tiny_trace()
        forward = _tiny.forward_tiny(numeric, observed, saved)
        for step in saved.steps:
            trace.add(f"{prefix}_{step['id']}", f"{'Prefill' if call_index == 0 else 'Uncached decode'}: {step['label']}", step["equation"],
                      f"Actual call{call_index}, absolute positions 0..{forward['T'] - 1}, no K/V reuse. Kernel explanation: {step['explanation']}", step["inputs"], step["outputs"])
        tensors.extend({**record, "id": f"{stem}{record['id']}",
                        "provenance": f"Actual call{call_index} {'prefill' if call_index == 0 else 'uncached full-prefix decode'}, absolute positions 0..{forward['T'] - 1}. {record['provenance']}"}
                       for record in forward["tensors"])
        model_calls += 1
        work_tokens += forward["T"]
        score_cells += forward["T"] * forward["T"]
        if call_index > 0:
            consumed += 1
            consumed_generated[call_index - 1] = 1
        last_row = forward["T"] - 1
        last, position, previous_seed = forward["rows"][last_row], len(logical_ids), seed
        selected_row, selected_id = last["nextRow"], last["nextID"]
        sampling_summary, sampling_outputs = {}, {}
        if strategy == 1:
            options = {key: s[key] for key in _sampling.OPTION_FIELDS}
            options["seed"] = seed
            sample = _sampling.sample_next(last["logits"], options, trace, f"{prefix}_sample")
            selected_row, selected_id = sample["sampledRow"], sample["sampledID"]
            sampling_probability = sample["sampledProbability"]
            temperature_probability = sample["base"]["probabilities"][selected_row]
            sampling_probabilities.append(sampling_probability)
            temperature_probabilities.append(temperature_probability)
            sampling_summary.update({f"{prefix}SelectedSamplingProbability": sampling_probability,
                                     f"{prefix}SelectedTemperatureBaseProbability": temperature_probability})
            sampling_outputs.update(selectedTemperatureBaseProbability=temperature_probability, selectedSamplingProbability=sampling_probability)
            seed = sample["rng"]["nextSeed"]
            draws += sample["rng"]["drawCount"]
            sampling_summary.update({f"{prefix}Uniform": sample["rng"]["uniform"], f"{prefix}CandidateCount": sample["candidateCount"], f"{prefix}Fallback": sample["fallback"]})
            tensors.extend({**record, "id": f"{stem}Sample{record['id']}", "provenance": f"Actual call{call_index} last-row sampling. {record['provenance']}"}
                           for record in sample["tensors"])
        model_probability = last["probabilities"][selected_row]
        trace.add(f"{prefix}_decision", "Choose from the last row of this actual observed-prefix call", "greedy: saved strict-logit argmax, zero draws; sampling: actual sampleNext on saved last-row logits, one draw",
                  "The raw model probability is gathered at the selected compact row of the actual unscaled last-row P. Sampling additionally saves the selected temperature-base and final-policy probabilities, which need not equal the raw model P.",
                  dict(callIndex=call_index, observedLength=forward["T"], lastRow=last_row, outputPosition=position, strategy=strategy, seedBefore=previous_seed),
                  dict(selectedRow=selected_row, selectedID=selected_id, selectedModelProbability=model_probability, **sampling_outputs,
                       seedAfter=seed, rngDrawCount=draws, cacheUsed=0, cacheEntries=0))
        logical_ids.append(selected_id)
        emitted.append(selected_id)
        consumed_generated.append(0)
        stopped_eos = int(selected_id == 512)
        budget_reached = int(len(emitted) >= s["maxNew"])
        context_exceeded = int(len(logical_ids) > 3)
        stop_code = STOP_EOS if stopped_eos else STOP_TOKEN_BUDGET if budget_reached else STOP_CONTEXT_LIMIT if context_exceeded else 0
        trace.add(f"{prefix}_append", "Append one actual ID, then apply EOS → budget → context precedence", "ResultIDs append selectedID; stopCode=EOS?1:budget?2:nextContext>3?3:0",
                  "A terminal emitted ID remains a pending logical output. It has no fabricated neural row. Only a continuing non-EOS ID becomes part of the next full-prefix input; tokenization is not repeated.",
                  dict(selectedID=selected_id, EOS=512, outputPosition=position, maxNew=s["maxNew"], contextLimit=3),
                  dict(generatedTokens=len(emitted), logicalResultTokenCount=len(logical_ids), stoppedEOS=stopped_eos, budgetReached=budget_reached,
                       contextExceeded=context_exceeded, stopCode=stop_code, continueLoop=int(stop_code == 0)))
        lengths.append(forward["T"])
        last_rows.append(last_row)
        positions.append(position)
        selected_rows.append(selected_row)
        model_probabilities.append(model_probability)
        work_running.append(work_tokens)
        score_running.append(score_cells)
        call_summary.update({f"{prefix}WorkTokens": forward["T"], f"{prefix}ScoreCells": forward["T"] * forward["T"], f"{prefix}LastRow": last_row,
                             f"{prefix}OutputPosition": position, f"{prefix}SelectedRow": selected_row, f"{prefix}SelectedID": selected_id,
                             f"{prefix}SelectedModelProbability": model_probability, f"{prefix}SeedBefore": previous_seed, f"{prefix}SeedAfter": seed,
                             f"{prefix}StopCode": stop_code, **sampling_summary})
        if stop_code:
            break
        observed = np.array(logical_ids, dtype=np.int32)
    stopped_eos, stopped_budget, stopped_context = int(stop_code == 1), int(stop_code == 2), int(stop_code == 3)
    result_ids, generated_ids = np.array(logical_ids, dtype=np.int32), np.array(emitted, dtype=np.int32)
    reverse = _token.TokenTrace()
    reconstructed = _bpe.decode_bpe_ids(result_ids, _tokenizer_rules(prompt), stopped_eos, "result", reverse)
    result_bytes = reconstructed["bytes"]
    if len(result_bytes) > 14:
        raise NumericalFault("UNSUPPORTED_SIZE", "Result expansions exceed the declared 14-byte bound.")
    for step in reverse.steps:
        trace.add(step["id"], step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])

    def integer(identifier, axis, values, provenance):
        return _token.tensor(identifier, axis, np.array(values, dtype=np.int32), provenance)

    def floating(identifier, values, provenance):
        return _tiny._float_tensor(identifier, [model_calls], ["Emission"], np.array(values, dtype=np.float64), provenance)

    tensors.extend([
        integer("PromptIDs", "PromptPosition", prompt_ids, "Actual EOS-off BPE prompt, tokenized exactly once."),
        integer("GeneratedIDs", "Emission", generated_ids, "Actual emitted public IDs in decision order, including a stopping EOS if present."),
        integer("ResultIDs", "LogicalPosition", result_ids, "Exact prompt IDs followed by actual emissions; no retokenization."),
        integer("ConsumedGenerated", "Emission", consumed_generated, "1 only if this generated ID was actually fed into a subsequent forward call; terminal tail remains0."),
        integer("ObservedIDs", "ObservedPosition", observed, "Exact prefix processed by the final actual forward call; excludes the terminal emitted tail."),
        integer("CallLengths", "ModelCall", lengths, "Actual number of observed token rows in each full-prefix call."),
        integer("CallLastRows", "ModelCall", last_rows, "Actual last computed row used for each decision."),
        integer("OutputPositions", "Emission", positions, "Absolute logical output slot selected by each last-row decision; terminal slot has no computed row."),
        integer("SelectedRows", "Emission", selected_rows, "Actual selected compact class for each emission."),
        floating("SelectedModelProbabilities", model_probabilities, "Actual unscaled last-row model P gathered at each selected compact class, including sampled non-greedy choices."),
    ])
    if strategy == 1:
        tensors.extend([
            floating("SelectedTemperatureBaseProbabilities", temperature_probabilities, "Selected compact-class probabilities from the actual full temperature-scaled base distribution, before filtering."),
            floating("SelectedSamplingProbabilities", sampling_probabilities, "Actual FinalP gathered at each selected compact class; sampling-policy probability, separate from raw model P."),
        ])
    tensors.extend([
        integer("WorkRunning", "ModelCall", work_running, "Actual cumulative number of token rows recomputed, including old-prefix rows."),
        integer("ScoreRunning", "ModelCall", score_running, "Actual cumulative full T*T raw query/key score cells, including future masked cells."),
        integer("PendingID", "PendingTail", [emitted[-1]], "Final emitted logical ID, not processed by an extra neural call."),
        integer("PendingPosition", "PendingTail", [len(logical_ids) - 1], "Logical slot of final unprocessed emitted ID; not a fabricated forward position."),
        integer("ResultBytes", "Bytes", result_bytes, "Actual learned-piece expansions passed to the strict reverse decoder; stopping EOS emits no bytes."),
    ])
    trace.add("finish", "Keep logical emissions, consumed novel IDs and recomputed work distinct", "generatedTokens=modelCalls; newTokensConsumed=modelCalls-1; final emitted tail is pending",
              "At most two decisions and a three-observed-token context. All actual forward tensors and steps are retained, with no target, loss, gradient, training or cache operation.",
              dict(promptTokens=len(prompt_ids), maxNew=s["maxNew"], strategy=strategy, initialSeed=s["seed"]),
              dict(generatedTokens=len(emitted), modelCalls=model_calls, workTokens=work_tokens, finalSeed=seed, newTokensConsumed=consumed,
                   rngDrawCount=draws, logicalResultTokenCount=len(logical_ids), stopCode=stop_code, resultByteCount=len(result_bytes)))
    summary = dict(generatedTokens=len(emitted), modelCalls=model_calls, workTokens=work_tokens, finalSeed=seed,
                   promptTokens=len(prompt_ids), newTokensConsumed=consumed, generatedCount=len(emitted), logicalResultTokenCount=len(logical_ids),
                   cacheUsed=0, cacheEntries=0, stoppedEOS=stopped_eos, stopCode=stop_code, stoppedContext=stopped_context, stoppedBudget=stopped_budget,
                   currentObservedLength=len(observed), rngDrawCount=draws, scoreCells=score_cells, pendingTail=1, pendingID=emitted[-1], pendingPosition=len(logical_ids) - 1,
                   selectedID=emitted[-1], selectedModelProbability=model_probabilities[-1])
    if strategy == 1:
        summary.update(selectedTemperatureBaseProbability=temperature_probabilities[-1], selectedSamplingProbability=sampling_probabilities[-1])
    summary.update(classCount=V, actualMerges=numeric["merges"], strategy=strategy, temperature=s["temperature"], topK=s["topK"], topP=s["topP"], initialSeed=s["seed"], maxNew=s["maxNew"],
                   B=1, D=2, H=1, Dk=2, Dv=2, hiddenWidth=3, byteBound=6, contextLimit=3, resultByteCount=len(result_bytes))
    summary.update(call_summary)
    tokenizer_names = ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal")
    summary.update({f"tokenizer_{key}": prompt["outputs"][key] for key in tokenizer_names})
    result = trace.result(summary, tensors)
    result["texts"] = dict(input=s["text"], decoded=reconstructed["decoded"],
                           strategy="Greedy: highest actual unscaled computed logit; exact ties retain lowest compact class; zero RNG draws." if strategy == 0 else "Sampling: temperature, full stable P, public-ID score ties, top-k, top-p, final normalization, ascending-public-ID CDF; one LCG draw per decision.",
                           stopReason=STOP_REASONS[stop_code],
                           stopPolicy="After appending: EOS first, then maxNew budget, then whether another full-prefix call would exceed three observed tokens.",
                           pendingPolicy="The final emitted ID is logical output only. It is not fed through an extra forward call, RoPE position, embedding gather or readout.",
                           cachePolicy="First call is prefill; subsequent call is uncached full-prefix decode at absolute positions 0..T-1. cacheUsed=0, cacheEntries=0.",
                           platformPolicy="A seed fixes the LCG stream. Elementary-library rounding near filter or CDF boundaries may change a valid token path; each actual saved path needs conditional-witness verification.",
                           modelVocabulary=["0: a / ID97", "1: b / ID98", "2: EOS / ID512", "3: ab / ID256 (merges>=1)", "4: abab / ID257 (merges=2)"],
                           **{f"tokenizer_{key}": value for key, value in prompt["texts"].items()})
    return json.loads(json.dumps(result, allow_nan=False, ensure_ascii=False))


def source_self_check():
    """DEFERRED leaf assertions; invokes no other file's self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_tiny.__file__).resolve() == _ROOT / "p10" / "tiny_reference.py"
    assert Path(_iv39.__file__).resolve() == _ROOT / "p09" / "iv39.py"
    assert Path(_sampling.__file__).resolve() == Path(__file__).resolve().with_name("sampling_reference.py")
    assert _tiny._ffn.NumericalFault is _tiny._component.NumericalFault
    assert len(DEFAULT_IV47) == 33 and list(DEFAULT_IV47) == ["text", *NUMERIC_DEFAULTS, "strategy", "temperature", "topK", "topP", "seed", "maxNew"]
    state = dict(DEFAULT_IV47)
    result = generation_record(state)
    tensors = {record["id"]: record for record in result["tensors"]}
    assert list(result) == ["status", "outputs", "steps", "tensors", "texts"]
    assert tensors["PromptIDs"]["values"] == [97] and tensors["GeneratedIDs"]["values"] == [97, 97]
    assert tensors["ResultIDs"]["values"] == [97, 97, 97] and result["texts"]["decoded"] == "aaa"
    assert tensors["Call0InputIDs"]["values"] == [97] and tensors["Call1InputIDs"]["values"] == [97, 97]
    assert tensors["ConsumedGenerated"]["values"] == [1, 0] and tensors["ObservedIDs"]["values"] == [97, 97]
    assert tensors["OutputPositions"]["values"] == [1, 2] and tensors["CallLengths"]["values"] == [1, 2]
    assert len(result["steps"]) == 236 and len(result["tensors"]) == 227
    assert [result["outputs"][key] for key in ("generatedTokens", "modelCalls", "workTokens", "finalSeed", "newTokensConsumed", "rngDrawCount", "scoreCells")] == [2, 2, 3, 1196435762, 1, 2, 5]
    assert result["texts"]["stopReason"] == "TOKEN_BUDGET" and tensors["PendingPosition"]["values"] == [2]
    greedy = generation_record({**state, "strategy": 0})
    assert len(greedy["steps"]) == 198 and len(greedy["tensors"]) == 147
    assert greedy["outputs"]["rngDrawCount"] == 0 and greedy["outputs"]["finalSeed"] == 0
    assert not any("_sample_" in step["id"] for step in greedy["steps"])
    assert not any("Sample" in record["id"] or record["id"].startswith("SelectedTemperature") for record in greedy["tensors"])
    assert "selectedSamplingProbability" not in greedy["outputs"] and "selectedTemperatureBaseProbability" not in greedy["outputs"]
    context = generation_record({**state, "text": "aaa", "strategy": 0})
    assert context["outputs"]["modelCalls"] == 1 and context["outputs"]["logicalResultTokenCount"] == 4 and context["texts"]["stopReason"] == "CONTEXT_LIMIT"
    budget = generation_record({**state, "text": "aaa", "strategy": 0, "maxNew": 1})
    assert budget["texts"]["stopReason"] == "TOKEN_BUDGET"
    eos = generation_record({**state, "strategy": 0, "b2": 4, **{f"u{d}{c}": 0 for d in range(2) for c in range(5)}})
    assert eos["outputs"]["modelCalls"] == 1 and eos["outputs"]["newTokensConsumed"] == 0 and eos["texts"]["decoded"] == "a"
    assert eos["texts"]["stopReason"] == "EOS" and not any(record["id"].startswith("Call1") for record in eos["tensors"])
    fixed = generation_record({**state, "text": "ab", "merges": 2, "strategy": 0, "maxNew": 1, "b3": 4,
                               **{f"u{d}{c}": 0 for d in range(2) for c in range(5)}})
    fixed_tensors = {record["id"]: record for record in fixed["tensors"]}
    assert fixed_tensors["PromptIDs"]["values"] == [256] and fixed_tensors["ResultIDs"]["values"] == [256, 256] and fixed["texts"]["decoded"] == "abab"
    distinct = generation_record({**state, **{f"e{r}{d}": 0 for r in range(5) for d in range(2)}, "b1": 1, "b2": -1, "temperature": 2, "topK": 2, "maxNew": 1})
    t = {record["id"]: record for record in distinct["tensors"]}
    assert distinct["outputs"]["selectedID"] == 97 and t["Call0NextIDs"]["values"] == [98]
    assert distinct["outputs"]["selectedModelProbability"] == t["Call0P"]["values"][0]
    assert distinct["outputs"]["selectedModelProbability"] != t["Call0NextProbability"]["values"][0]
    assert distinct["outputs"]["selectedModelProbability"] < distinct["outputs"]["selectedTemperatureBaseProbability"] < distinct["outputs"]["selectedSamplingProbability"]
    assert distinct["outputs"]["selectedSamplingProbability"] == t["Call0SampleFinalP"]["values"][0]
    for patch, code in ((dict(text=[]), "INVALID_INPUT"), (dict(text="\ud800", seed=True), "NONFINITE"), (dict(text=""), "UNAVAILABLE"),
                        (dict(text="a" * 7), "UNSUPPORTED_SIZE"), (dict(text="\ud800"), "INVALID_INPUT"), (dict(text="🦊🦊"), "UNSUPPORTED_SIZE"),
                        (dict(text="c"), "UNAVAILABLE"), (dict(text="aaaa"), "UNSUPPORTED_SIZE"),
                        (dict(strategy=0, temperature=0), "INVALID_INPUT"), (dict(strategy=0, b4=True), "NONFINITE")):
        rejected = guarded(generation_record)({**state, **patch})
        assert list(rejected) == ["status", "code", "reason"] and rejected["code"] == code
    for text, merges, code in (([], float("nan"), "INVALID_INPUT"), ("\ud800", True, "NONFINITE"), ("\ud800", 3, "INVALID_INPUT"), ("a", 0.5, "INVALID_INPUT")):
        try:
            generation_prompt(text, merges)
        except _DEPENDENCY_FAULTS as error:
            assert error.code == code
        else:
            raise AssertionError("Direct prompt helper accepted invalid input")
    prompt, ids = generation_prompt("aaa", 0)
    assert ids.dtype == np.dtype(np.int32) and ids.tolist() == [97, 97, 97] and prompt["outputs"]["eos"] == 0
    for fault in _DEPENDENCY_FAULTS:
        def raises(unused):
            raise fault("INVALID_INPUT", "declared fault-family check")
        assert guarded(raises)({})["code"] == "INVALID_INPUT"
    result["outputs"].clear()
    tensors["Call0P"]["values"][0] = -1
    again = generation_record(state)
    assert again["outputs"]["generatedTokens"] == 2 and state == dict(DEFAULT_IV47)
