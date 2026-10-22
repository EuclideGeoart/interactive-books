"""IV53 actual six-update experiment mechanics — SOURCE ONLY, UNRUN.

Owner-adopted complete public binding preserves both full old tokenizers and
forwards, all six stateful updates, all49 config/state words and every actual
comparison. Import and ordinary queries execute zero self-checks.
"""
from copy import deepcopy
import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "_p13_iv53_checkpoint", Path(__file__).resolve().with_name("checkpoint_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent checkpoint_reference.py")
_checkpoint = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_checkpoint)
DEFAULT_IV53 = _checkpoint.DEFAULT_IV53


def mechanics_experiment(state):
    """INTERNAL evidence holder, consumed once by the complete public binder.

    The pure codec uses adopted fixed compiled model/data/operation strings.
    The public binder reuses these actual operations and saved evidence.
    """
    raw = _checkpoint.raw_state(state)
    config = _checkpoint.optimizer_config(raw)
    trace = _checkpoint._training.TrainingTrace()
    trace.add("setup", "Declare the fixed three-update resumption experiment", "baseline3; prefix=split; suffix=3-split; actual updates=6",
              "All five raw finite-number checks precede every finite domain check. Only the fifteen readout parameters train; all old full-forward evidence is retained.",
              dict(raw), dict(totalUpdates=3, realUpdates=6, tokenizerCalls=2, appendedEOS=2, fullForwardCalls=2, classCount=3, trainableParameters=15, beta1=0.5, beta2=0.5, epsilon=1e-8))
    context = _checkpoint.fixed_context(trace)
    initial = _checkpoint.initial_state(raw, trace)

    def updates(start, count, branch):
        current, records = _checkpoint.checkpoint_state(start, raw["optimizer"], count), []
        for _ in range(count):
            index = current["completedUpdates"] + 1
            record = _checkpoint.transition(current, context, config, trace, f"{branch}_{index}")
            records.append(record)
            current = deepcopy(record["after"])
        return current, records

    baseline, baseline_rows = updates(initial, 3, "baseline")
    prefix, prefix_rows = updates(initial, raw["split"], "prefix")
    encoded = _checkpoint.encode_checkpoint(prefix, config, trace)
    decoded = _checkpoint.decode_checkpoint(encoded["text"], config, trace, remaining=3 - raw["split"])
    restored = _checkpoint.recover_state(decoded["state"], raw, trace)
    resumed, resumed_rows = updates(restored, 3 - raw["split"], "resume")
    comparison = _checkpoint.compare_states(baseline, resumed)
    roundtrip = _checkpoint.compare_states(prefix, decoded["state"])
    return dict(raw=raw, config=config, context=context, initial=deepcopy(initial), baseline=baseline,
                prefix=prefix, encoded=encoded, decoded=decoded, restored=restored, resumed=resumed,
                baselineRows=baseline_rows, prefixRows=prefix_rows, resumedRows=resumed_rows,
                comparison=comparison, roundtrip=roundtrip, steps=deepcopy(trace.steps))


def derive_iv53(state):
    """Complete IV53 record; raw5 replacement, actual six updates, no checks."""
    try:
        return _derive_iv53(state)
    except _checkpoint.KNOWN_FAULTS as error:
        return dict(status="unavailable", code=error.code, reason=str(error))


def _derive_iv53(state):
    experiment = mechanics_experiment(state)
    raw, context = experiment["raw"], experiment["context"]
    initial, baseline, prefix = (experiment[key] for key in ("initial", "baseline", "prefix"))
    encoded, decoded, recovered, resumed = (experiment[key] for key in ("encoded", "decoded", "restored", "resumed"))
    baseline_rows, prefix_rows, resumed_rows = (experiment[key] for key in ("baselineRows", "prefixRows", "resumedRows"))
    interrupted_rows = prefix_rows + resumed_rows
    trace = _checkpoint._training.TrainingTrace()
    trace.steps = experiment["steps"]
    tensors, tokenizer_outputs = [], {}
    class_ids = context["classIDs"]
    parameter_keys = list(_checkpoint._training.PARAMETER_KEYS)
    fields = ["tAdam", "completedUpdates", "rng", "order0", "order1", "cursor", "epoch"]
    texts = dict(
        docA="a", docB="b",
        trainingScope="Six genuine readout-only updates: baseline3 plus interrupted prefix and decoded suffix totaling3. Actual old fixed encoder features; no full Transformer gradients or final diagnostic evaluation.",
        tokenizerPolicy="Two actual IV51 helper calls use old EOS-off IV39 tokenization with corpus abab and merges0. Each helper appends exactly one explicit EOS512. Positions restart at zero.",
        objectivePolicy="Each consumed sample has one actual input token, known target EOS512, mask1 and N1. Its loss is evaluated BEFORE its associated update: gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N.",
        optimizerPolicy="Fixed beta1=beta2=0.5 and represented epsilon1e-8, outside sqrt. Every coordinate uses the same old theta, moments and gradient; SGD leaves unused Adam moments/tAdam zero. Eta0 still consumes data and advances counters; Adam still updates moments.",
        iteratorPolicy="Draw one pedagogical uint32 LCG state to prefetch the initial two-item order. Select order[cursor]. After a successful update advance cursor; cursor2 resets0, increments epoch and immediately draws/prefetches the next order. RNG is the state for the next fresh order; saved current order is independently authoritative.",
        recoveryPolicy="Decode the valid normal prefix first. Mode0 restores all fields; mode1 changes ONLY m/v to positive zeros; mode2 changes ONLY future RNG to raw seed; mode3 changes ONLY cursor to0. Some interventions coincide with the baseline; no divergence is forced.",
        checkpointPolicy="Array-only standard JSON with ten fixed slots. Forty-five state and four config floats use sixteen-digit lowercase big-endian binary64 words. Decode validates structure/config/context, not authentic origin. Saved original text is retained; no editable parser UI or re-encode computation is needed.",
        numericCoherence="Actual saved Y comes from two complete old forwards. Each readout, NLL and gradient uses the same current-theta evaluation. Finite public helper operands alone do not authenticate encoder origin or historical execution. Normal count/order relations are witnessed facts, never universal decoder guards.",
        backendPolicy="Mode0 identity follows from exact decoded state and deterministic transitions on the same operation backend. Word losslessness does not prove cross-language, CPU/GPU, libm, compiler, fusion or nondeterministic backend identity. Changing selected samples means these pre-update losses are not one monotone evaluation curve.",
        powerPremise="The helper computes and retains actual powers, corrections, root and epsilon arithmetic. The conditional operation premise for beta=1/2 at t1,2,3 is exact powers 1/2,1/4,1/8 and corrections 1/2,3/4,7/8; the later independent validation must check this premise. No arbitrary pow accuracy claim.",
        provenance="Authored fixed raw a/b documents, actual old tokenizer and full forwards, deterministic default encoder and explicit seeded pedagogical LCG. No hidden randomness, external corpus, pretrained weights or history registry.",
        modelVocabulary=[f"compact row {row}: public ID {identifier}" for row, identifier in enumerate(class_ids)],
        parameterKeys=parameter_keys,
        stateFields=["theta[15]", "m[15]", "v[15]", "tAdam", "completedUpdates", "rng", "order[2]", "cursor", "epoch"],
        checkpointSlots=["version", "modelIdentity", "dataIdentity", "operationIdentity", "config", "thetaWords", "mWords", "vWords", "counters", "iterator"],
        configFields=["optimizer", "etaWord", "beta1Word", "beta2Word", "epsilonWord"],
        lossFields=["max", "targetLogit", "logS", "probability", "gap", "nll", "weightedNLL", "lossSum", "meanNLL"],
        comparisonFields=fields,
        bitWordOrder=["eta", "beta1", "beta2", "epsilon"] + [f"{key}:{name}" for key in ("theta", "m", "v") for name in parameter_keys],
        modelIdentity=_checkpoint.CHECKPOINT_IDENTITIES["model"], dataIdentity=_checkpoint.CHECKPOINT_IDENTITIES["data"], operationIdentity=_checkpoint.CHECKPOINT_IDENTITIES["operation"],
    )

    def save_float(identifier, shape, axes, values, provenance):
        record = _checkpoint._training._tiny._component.tensor(identifier, shape, axes, values, provenance)
        tensors.append(record)
        return record

    def save_int(identifier, shape, axes, values, provenance):
        record = save_float(identifier, shape, axes, values, provenance)
        if any(int(number) != number or number < -2147483648 or number > 2147483647 for number in values):
            raise _checkpoint.NumericalFault("INVALID_INPUT", f"{identifier} requires signed int32 values.")
        record["dtype"], record["precision"] = "int32", 0
        record["values"] = _checkpoint.np.array(values, dtype=_checkpoint.np.int32).reshape(-1).tolist()

    def save_scoped(records, scope, provenance):
        for original in records:
            record = deepcopy(original)
            record["id"], record["provenance"] = f"{scope}_{original['id']}", provenance + original["provenance"]
            tensors.append(record)

    def save_state(scope, current):
        save_float(scope + "_Theta", [15], ["Parameter"], current["theta"], "Detached actual continuation parameters in TRAINABLE_KEYS order; finite derived values have no raw editor clamp.")
        save_float(scope + "_M", [15], ["Parameter"], current["m"], "Detached actual first moments, preserving all finite bits including signed zero.")
        save_float(scope + "_V", [15], ["Parameter"], current["v"], "Detached actual nonnegative second moments; numerical nonnegativity admits signed zero.")
        save_int(scope + "_Counters", [2], ["Counter"], [current["tAdam"], current["completedUpdates"]], "Ordered Adam-only tAdam, global completedUpdates; bounded integer value semantics.")
        rng = save_float(scope + "_RNG", [1], ["RNGState"], [current["rng"]], "Exact uint32 future generator state stored as float64, never overflowed into signed int32.")
        rng["precision"] = 0
        save_int(scope + "_Order", [2], ["OrderPosition"], current["order"], "Actual independently authoritative current prefetched two-item order.")
        save_int(scope + "_Position", [2], ["IteratorField"], [current["cursor"], current["epoch"]], "Ordered cursor,epoch; structural state does not certify relation to completedUpdates.")

    for d, document in enumerate(context["documents"]):
        scope = "docA" if d == 0 else "docB"
        old = document["record"]
        save_scoped(old["tensors"], scope, f"Actual {scope} IV39 call; fixed corpus abab, EOS off. ")
        for key in ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"):
            tokenizer_outputs[f"{scope}_{key}"] = old["outputs"][key]
        for key, value in old["texts"].items():
            texts[f"{scope}_{key}"] = deepcopy(value)
        save_int(scope + "_ContentIDs", [len(document["contentIDs"])], ["ContentPosition"], document["contentIDs"].tolist(), "Actual old EOS-off TargetIDs, copied without lookup or retokenization.")
        save_int(scope + "_SequenceIDs", [len(document["sequenceIDs"])], ["DocumentPosition"], document["sequenceIDs"].tolist(), "Actual content IDs followed by exactly one explicit EOS512.")
    save_int("ActiveIDs", [len(class_ids)], ["Class"], class_ids, "Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.")
    for d, forward in enumerate(context["forwards"]):
        scope = "forwardA" if d == 0 else "forwardB"
        save_scoped(forward["result"]["tensors"], scope, f"Actual isolated {scope} at initial weights; positions restart at zero. ")
    save_state("Initial", initial)

    def save_rows(rows, branch):
        for row in rows:
            scope = f"{branch}_{row['after']['completedUpdates']}"
            save_state(scope + "_Before", row["before"])
            distribution, loss, gradients = row["distribution"], row["loss"], row["gradients"]
            save_scoped(distribution["tensors"], scope, f"Actual {scope} current readout on saved initial Y, not another encoder forward. ")
            loss_values = [distribution["max"], distribution["logits"][2], distribution["logS"], distribution["probabilities"][2]] + list(loss.values())
            save_float(scope + "_Loss", [9], ["LossField"], loss_values, "Actual same-evaluation pre-update loss fields in texts.lossFields order; every mask/add/division is performed.")
            save_float(scope + "_dLogits", [1, 5], ["PredictionRow", "ModelRow"], gradients["rowGradients"], "Actual same-evaluation mask*(P-indicator)/N; inactive structural zeros, no fabricated inactive P.")
            save_float(scope + "_dU", [2, 5], ["D", "ModelRow"], gradients["dU"], "Actual fixed Y products accumulated from zero in the accepted helper order.")
            save_float(scope + "_db", [5], ["ModelRow"], gradients["db"], "Actual same-evaluation logit derivatives accumulated from zero.")
            save_float(scope + "_Gradient", [15], ["Parameter"], gradients["gradient"], "All fifteen analytic current-theta readout-only derivatives in TRAINABLE_KEYS order.")
            save_state(scope + "_After", row["after"])

    save_rows(baseline_rows, "baseline")
    save_state("BaselineFinal", baseline)
    save_rows(prefix_rows, "prefix")
    save_state("Prefix", prefix)
    save_state("Decoded", decoded["state"])
    save_state("Recovered", recovered)
    save_rows(resumed_rows, "resume")
    save_state("ResumedFinal", resumed)
    texts.update(checkpointJSON=encoded["text"], checkpointWords=encoded["stateWords"], checkpointConfigWords=encoded["configWords"])
    for name, bits in (("CheckpointBits", encoded["bits"]), ("DecodedBits", decoded["bits"])):
        save_int(name, [49, 2], ["Word", "Half"], bits, "All49 actual big-endian binary64 conversions: four config then theta15,m15,v15; signed int32 high/low halves, no flattened oversized axis.")

    roundtrip, final = [[], [], []], [[], [], []]
    for k in range(15):
        inputs, outputs = dict(k=k), {}
        for a, key in enumerate(("theta", "m", "v")):
            inputs.update({"prefix" + key: prefix[key][k], "decoded" + key: decoded["state"][key][k], "baseline" + key: baseline[key][k], "resumed" + key: resumed[key][k]})
            exact, equal = int(experiment["roundtrip"][key][k]), int(experiment["comparison"][key][k])
            outputs.update({"roundtrip" + key: exact, key + "Equal": equal})
            roundtrip[a].append(exact)
            final[a].append(equal)
        trace.add(f"compare_parameter_{k}", "Compare actual decoded and final coordinate bits",
                  "finite float equality=Object.is, including signed zero; compare theta,m,v separately",
                  "Every coordinate is compared. Final differences are allowed for declared interventions; unchanged interventions are also legitimate.", inputs, outputs)

    def discrete(current):
        return [current["tAdam"], current["completedUpdates"], current["rng"], *current["order"], current["cursor"], current["epoch"]]

    prefix_fields, decoded_fields, baseline_fields, resumed_fields = map(discrete, (prefix, decoded["state"], baseline, resumed))
    roundtrip_fields, final_fields, field_inputs, field_outputs = [], [], {}, {}
    for i, key in enumerate(fields):
        field_inputs.update({"prefix_" + key: prefix_fields[i], "decoded_" + key: decoded_fields[i], "baseline_" + key: baseline_fields[i], "resumed_" + key: resumed_fields[i]})
        exact, equal = int(prefix_fields[i] == decoded_fields[i]), int(baseline_fields[i] == resumed_fields[i])
        field_outputs.update({"roundtrip_" + key: exact, "equal_" + key: equal})
        roundtrip_fields.append(exact)
        final_fields.append(equal)
    trace.add("compare_fields", "Compare every discrete continuation field", "integer fields use exact numeric value equality; order has two separately compared entries",
              "Weights alone cannot certify future RNG, iterator or optimizer-counter restoration. No normal-history relation is substituted for these actual field comparisons.", field_inputs, field_outputs)
    save_int("RoundtripCoordinatesEqual", [3, 15], ["StateVector", "Parameter"], [flag for vector in roundtrip for flag in vector], "Object.is equality for prefix versus decoded theta,m,v, in that vector order.")
    save_int("FinalCoordinatesEqual", [3, 15], ["StateVector", "Parameter"], [flag for vector in final for flag in vector], "Object.is equality for actual baseline versus resumed final theta,m,v, in that vector order.")
    save_int("RoundtripFieldsEqual", [7], ["ContinuationField"], roundtrip_fields, "Exact numeric equality for prefix versus decoded fields in texts.comparisonFields order.")
    save_int("FinalFieldsEqual", [7], ["ContinuationField"], final_fields, "Exact numeric equality for baseline versus resumed fields in texts.comparisonFields order.")
    trajectory = dict(sampleLoss=[], gradient=[], theta=[], m=[], v=[], fields=[])
    for i, (a, b) in enumerate(zip(baseline_rows, interrupted_rows)):
        inputs = dict(baselineSample=a["docID"], resumedSample=b["docID"], baselineLoss=a["loss"]["meanNLL"], resumedLoss=b["loss"]["meanNLL"])
        outputs = dict(sampleEqual=int(a["docID"] == b["docID"]), lossEqual=int(_checkpoint.same_float(a["loss"]["meanNLL"], b["loss"]["meanNLL"])))
        trajectory["sampleLoss"].extend((outputs["sampleEqual"], outputs["lossEqual"]))
        for k in range(15):
            inputs.update({f"baselineGradient{k}": a["gradients"]["gradient"][k], f"resumedGradient{k}": b["gradients"]["gradient"][k]})
            equal = int(_checkpoint.same_float(a["gradients"]["gradient"][k], b["gradients"]["gradient"][k]))
            outputs[f"gradient{k}"] = equal
            trajectory["gradient"].append(equal)
            for key in ("theta", "m", "v"):
                inputs.update({f"baseline{key}{k}": a["after"][key][k], f"resumed{key}{k}": b["after"][key][k]})
                equal = int(_checkpoint.same_float(a["after"][key][k], b["after"][key][k]))
                outputs[f"{key}{k}"] = equal
                trajectory[key].append(equal)
        da, db = discrete(a["after"]), discrete(b["after"])
        for f, key in enumerate(fields):
            inputs.update({"baseline_" + key: da[f], "resumed_" + key: db[f]})
            equal = int(da[f] == db[f])
            outputs["equal_" + key] = equal
            trajectory["fields"].append(equal)
        trace.add(f"compare_update_{i + 1}", "Compare corresponding actual update records",
                  "compare sample, pre-update loss, all15 gradients, all45 post-update coordinates and all7 discrete fields",
                  "Corresponding optimizer-update indices are paired across different trace prefixes. Floating equality preserves zero signs; integer fields have value semantics.", inputs, outputs)
    save_int("TrajectorySampleLossEqual", [3, 2], ["Update", "Comparison"], trajectory["sampleLoss"], "Per update: actual sample identity, then Object.is pre-update loss equality.")
    for name, key in (("Gradient", "gradient"), ("Theta", "theta"), ("M", "m"), ("V", "v")):
        save_int(f"Trajectory{name}Equal", [3, 15], ["Update", "Parameter"], trajectory[key], "Object.is comparison of corresponding actual baseline/interrupted update records; no tolerance or display rounding.")
    save_int("TrajectoryFieldsEqual", [3, 7], ["Update", "ContinuationField"], trajectory["fields"], "Per-update exact numeric field comparisons in texts.comparisonFields order.")
    roundtrip_equal = int(all(flag == 1 for vector in roundtrip for flag in vector) and all(flag == 1 for flag in roundtrip_fields))
    theta_equal, m_equal, v_equal = (int(all(flag == 1 for flag in vector)) for vector in final)
    state_equal = int(theta_equal == m_equal == v_equal == 1 and all(flag == 1 for flag in final_fields))
    trajectory_equal = int(all(flag == 1 for entries in trajectory.values() for flag in entries))
    all_rows = baseline_rows + prefix_rows + resumed_rows
    real_updates = readout_calls = len(all_rows)
    rng_draws = sum(step["id"] == "initial_rng" or step["id"].endswith("_rng") for step in trace.steps)
    tokenizer_frames = sum(len(doc["record"]["steps"]) for doc in context["documents"])
    forward_frames = sum(len(forward["steps"]) for forward in context["forwards"])
    trace.add("finish", "Disclose the actual complete experiment and comparisons", "realUpdates=3+split+(3-split); full state/trajectory equality reduce every saved flag",
              "No final objective evaluation, extra encoder calls, dropped no-op updates or truncated helper frames. Bit losslessness and same-backend deterministic continuation are separate from external origin/backend guarantees.",
              dict(tokenizerFrames=tokenizer_frames, forwardFrames=forward_frames, split=raw["split"], mode=raw["mode"]),
              dict(realUpdates=real_updates, readoutCalls=readout_calls, rngDraws=rng_draws, roundtripEqual=roundtrip_equal, thetaEqual=theta_equal, mEqual=m_equal, vEqual=v_equal,
                   stateEqual=state_equal, trajectoryEqual=trajectory_equal, baselineCompleted=baseline["completedUpdates"], resumedCompleted=resumed["completedUpdates"]))
    if len(trace.steps) > 512:
        raise _checkpoint.NumericalFault("UNSUPPORTED_SIZE", "IV53 supports at most 512 complete trace frames.")
    outputs = dict(
        seed=raw["seed"], split=raw["split"], mode=raw["mode"], eta=raw["eta"], optimizer=raw["optimizer"],
        totalUpdates=3, realUpdates=real_updates, baselineUpdates=len(baseline_rows), prefixUpdates=len(prefix_rows), resumeUpdates=len(resumed_rows),
        tokenizerCalls=2, appendedEOS=2, fullForwardCalls=2, readoutCalls=readout_calls, classCount=len(class_ids), trainableParameters=15, validTargets=1,
        checkpointSlots=10, stateWords=len(encoded["stateWords"]), configWords=len(encoded["configWords"]), totalWords=len(encoded["bits"])//2,
        checkpointCharacters=_checkpoint._training._packing._token.utf16_length(encoded["text"]), checkpointLimit=_checkpoint.MAX_CHECKPOINT_UNITS, encodeFrames=16, decodeFrames=16, rngDraws=rng_draws,
        roundtripEqual=roundtrip_equal, thetaEqual=theta_equal, mEqual=m_equal, vEqual=v_equal, countersEqual=int(final_fields[0] == final_fields[1] == 1), rngEqual=final_fields[2], orderEqual=int(final_fields[3] == final_fields[4] == 1),
        cursorEqual=final_fields[5], epochEqual=final_fields[6], stateEqual=state_equal, trajectoryEqual=trajectory_equal, baselineCompleted=baseline["completedUpdates"], resumedCompleted=resumed["completedUpdates"],
        baselineTAdam=baseline["tAdam"], resumedTAdam=resumed["tAdam"], baselineLossBefore3=baseline_rows[2]["loss"]["meanNLL"], resumedLossBefore3=interrupted_rows[2]["loss"]["meanNLL"],
        frames=len(trace.steps), tensorCount=len(tensors),
    )
    outputs.update(tokenizer_outputs)
    for step in trace.steps:
        for key, value in step["outputs"].items():
            outputs[f"{step['id']}_{key}"] = value
    return deepcopy(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))


def run():
    """Default/full raw5 JSON/'-' stdin; --self-check alone is explicit."""
    _checkpoint._training._packing.run(derive_iv53, DEFAULT_IV53, source_self_check)


def source_self_check():
    """Explicit DEFERRED experiment leaf; never calls another check leaf."""
    assert __debug__, "Deferred checks require assertions enabled."
    for optimizer in (0, 1):
        for split in (1, 2):
            record = mechanics_experiment({**DEFAULT_IV53, "optimizer": optimizer, "split": split})
            all_rows = record["baselineRows"] + record["prefixRows"] + record["resumedRows"]
            assert len(all_rows) == 6 and len(record["steps"]) <= 512
            assert len(record["context"]["forwards"]) == 2
            assert all(len(forward["result"]["tensors"]) == 57 for forward in record["context"]["forwards"])
            assert all(all(value) if type(value) is list else value for value in record["comparison"].values())
            assert all(all(value) if type(value) is list else value for value in record["roundtrip"].values())
            for row in all_rows:
                assert row["after"]["completedUpdates"] == row["before"]["completedUpdates"] + 1
                assert row["after"]["completedUpdates"] == 2*row["after"]["epoch"] + row["after"]["cursor"]
                assert row["after"]["order"] == ([0, 1] if row["after"]["rng"] < 2147483648 else [1, 0])
                assert len(row["gradients"]["gradient"]) == 15 and row["gradients"]["validTargets"] == 1
                assert row["loss"]["meanNLL"] == row["loss"]["nll"]
                if optimizer == 1:
                    setup = next(step for step in row["steps"] if step["id"].endswith("_optimizer_setup"))
                    expected = (0.5, 0.25, 0.125)[row["after"]["tAdam"] - 1]
                    assert setup["outputs"]["power1"] == setup["outputs"]["power2"] == expected
            # Pair actual arithmetic records; branch prefixes are presentation.
            continued = record["prefixRows"] + record["resumedRows"]
            for a, b in zip(record["baselineRows"], continued):
                assert a["docID"] == b["docID"] and a["distribution"] == b["distribution"]
                assert a["loss"] == b["loss"] and a["gradients"] == b["gradients"]
    correct = mechanics_experiment({**DEFAULT_IV53, "seed": 3})
    wrong = mechanics_experiment({**DEFAULT_IV53, "seed": 3, "mode": 2})
    assert [row["docID"] for row in correct["baselineRows"]] == [0, 1, 1]
    assert [row["docID"] for row in wrong["prefixRows"] + wrong["resumedRows"]] == [0, 1, 0]
    coincident = mechanics_experiment({**DEFAULT_IV53, "mode": 2})
    assert all(coincident["comparison"]["theta"]) and not coincident["comparison"]["rng"]
    cursor_noop = mechanics_experiment({**DEFAULT_IV53, "mode": 3, "split": 2})
    assert all(all(value) if type(value) is list else value for value in cursor_noop["comparison"].values())
    sgd_noop = mechanics_experiment({**DEFAULT_IV53, "mode": 1, "optimizer": 0})
    assert all(all(value) if type(value) is list else value for value in sgd_noop["comparison"].values())
    eta_zero = mechanics_experiment({**DEFAULT_IV53, "eta": 0})
    assert eta_zero["initial"]["theta"] == eta_zero["baseline"]["theta"]
    assert any(eta_zero["baseline"]["m"]) and eta_zero["baseline"]["completedUpdates"] == 3
    summary_keys = ["seed", "split", "mode", "eta", "optimizer", "totalUpdates", "realUpdates", "baselineUpdates", "prefixUpdates", "resumeUpdates", "tokenizerCalls", "appendedEOS", "fullForwardCalls", "readoutCalls", "classCount", "trainableParameters", "validTargets", "checkpointSlots", "stateWords", "configWords", "totalWords", "checkpointCharacters", "checkpointLimit", "encodeFrames", "decodeFrames", "rngDraws", "roundtripEqual", "thetaEqual", "mEqual", "vEqual", "countersEqual", "rngEqual", "orderEqual", "cursorEqual", "epochEqual", "stateEqual", "trajectoryEqual", "baselineCompleted", "resumedCompleted", "baselineTAdam", "resumedTAdam", "baselineLossBefore3", "resumedLossBefore3", "frames", "tensorCount"]
    text_keys = ["docA", "docB", "trainingScope", "tokenizerPolicy", "objectivePolicy", "optimizerPolicy", "iteratorPolicy", "recoveryPolicy", "checkpointPolicy", "numericCoherence", "backendPolicy", "powerPremise", "provenance", "modelVocabulary", "parameterKeys", "stateFields", "checkpointSlots", "configFields", "lossFields", "comparisonFields", "bitWordOrder", "modelIdentity", "dataIdentity", "operationIdentity"]
    for scope in ("docA", "docB"):
        summary_keys.extend(f"{scope}_{key}" for key in ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"))
        text_keys.extend(f"{scope}_{key}" for key in ("corpus", "input", "corpusDecoded", "decoded", "corpusLabels", "corpusExpansions", "targetLabels", "targetExpansions", "ruleLabels", "ruleExpansions", "trainingStop"))
    text_keys += ["checkpointJSON", "checkpointWords", "checkpointConfigWords"]

    def public_record(record):
        assert list(record) == ["status", "outputs", "steps", "tensors", "texts"] and record["status"] == "defined"
        assert len(summary_keys) == 67 and list(record["outputs"])[:67] == summary_keys
        assert len(text_keys) == 49 and list(record["texts"]) == text_keys
        assert len(record["steps"]) == record["outputs"]["frames"] == 496
        assert len(record["tensors"]) == record["outputs"]["tensorCount"] == 389
        assert record["outputs"]["realUpdates"] == record["outputs"]["readoutCalls"] == 6
        assert record["outputs"]["rngDraws"] == 3 and record["outputs"]["fullForwardCalls"] == 2
        aliases = []
        for step in record["steps"]:
            assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
            for key, value in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                aliases.append(alias)
                assert _checkpoint.same_float(record["outputs"][alias], value)
        assert list(record["outputs"])[67:] == aliases and len(set(aliases)) == len(aliases)
        assert len({step["id"] for step in record["steps"]}) == 496
        assert len({item["id"] for item in record["tensors"]}) == 389
        for item in record["tensors"]:
            assert list(item) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
            assert len(item["shape"]) == len(item["axes"]) == len(set(item["axes"]))
            assert all(type(d) is int and 1 <= d <= 64 for d in item["shape"])
            assert _checkpoint.math.prod(item["shape"]) == len(item["values"]) <= 4096
            assert item["provenance"] and item["dtype"] in ("float64", "int32", "bool")
            expected_type = int if item["dtype"] == "int32" else bool if item["dtype"] == "bool" else float
            assert all(type(value) is expected_type for value in item["values"])
            assert item["precision"] == (0 if item["dtype"] == "int32" or item["id"].endswith("_RNG") else 8)
        cells = {item["id"]: item for item in record["tensors"]}
        assert cells["CheckpointBits"]["shape"] == cells["DecodedBits"]["shape"] == [49, 2]
        assert cells["CheckpointBits"]["values"] == cells["DecodedBits"]["values"]
        assert len(record["texts"]["checkpointWords"]) == 45 and len(record["texts"]["checkpointConfigWords"]) == 4
        assert len(record["texts"]["bitWordOrder"]) == 49
        assert all(record["outputs"][key] == 1 for key in ("roundtripEqual", "thetaEqual", "mEqual", "vEqual", "stateEqual", "trajectoryEqual"))
        for scope in ("forwardA", "forwardB"):
            assert len([item for item in record["tensors"] if item["id"].startswith(scope + "_")]) == 57
        for scope in ("baseline_1", "baseline_2", "baseline_3", "prefix_1", "resume_2", "resume_3"):
            loss = cells[scope + "_Loss"]["values"]
            assert loss[4] == loss[0]-loss[1] and loss[5] == loss[4]+loss[2]
            assert loss[6] == 1*loss[5] and loss[7] == 0+loss[6] and loss[8] == loss[7]/1
            assert len(cells[scope + "_Gradient"]["values"]) == 15
        return cells

    public_record(derive_iv53(dict(DEFAULT_IV53)))
    signed = derive_iv53({**DEFAULT_IV53, "eta": -0.0})
    public_record(signed)
    assert _checkpoint.same_float(signed["outputs"]["eta"], -0.0)
    assert signed["texts"]["checkpointConfigWords"][0] == "8000000000000000"
    for state, code in (({}, "INVALID_INPUT"), ({**DEFAULT_IV53, "seed": -1, "optimizer": True}, "NONFINITE"),
                        ({**DEFAULT_IV53, "seed": 10**1000}, "INVALID_INPUT")):
        fault = derive_iv53(state)
        assert list(fault) == ["status", "code", "reason"] and fault["status"] == "unavailable" and fault["code"] == code

    # The actual CLI is exercised only inside this explicit deferred leaf.
    from contextlib import redirect_stdout
    from io import StringIO
    import sys
    cli, training = _checkpoint._training._packing, _checkpoint._training
    modules = (_checkpoint, training, cli, cli._iv39, cli._iv39._bpe,
               training._tiny, training._tiny._bpe, training._choice)
    saved_checks = [(module, module.source_self_check) for module in modules]
    saved_local = source_self_check
    saved_argv, saved_stdin = sys.argv, sys.stdin

    def forbidden_check():
        raise AssertionError("Query invoked a check leaf")

    try:
        for module, _ in saved_checks:
            module.source_self_check = forbidden_check
        globals()["source_self_check"] = forbidden_check
        default_json = cli.json.dumps(dict(DEFAULT_IV53))
        for query, stdin_text in ((None, None), (default_json, None), ("-", default_json),
                                  ("-", cli.json.dumps({**DEFAULT_IV53, "eta": -0.0})),
                                  ("{}", None), ('{"seed":0,"seed":1}', None), ("NaN", None), ("{", None)):
            sys.argv = ["iv53.py"] + ([] if query is None else [query])
            sys.stdin = StringIO("" if stdin_text is None else stdin_text)
            stream = StringIO()
            with redirect_stdout(stream):
                run()
            observed = cli.json.loads(stream.getvalue())
            if query in (None, default_json, "-"):
                public_record(observed)
                if stdin_text is not None and "-0.0" in stdin_text:
                    assert _checkpoint.same_float(observed["outputs"]["eta"], -0.0)
            else:
                assert list(observed) == ["status", "code", "reason"] and observed["status"] == "unavailable" and observed["code"] == "INVALID_INPUT"
        original_mechanics = mechanics_experiment
        try:
            for sentinel in (RuntimeError("unknown runtime"), ValueError("unknown semantic value")):
                def unknown(_):
                    raise sentinel
                globals()["mechanics_experiment"] = unknown
                sys.argv = ["iv53.py"]
                try:
                    run()
                except (RuntimeError, ValueError) as error:
                    assert error is sentinel
                else:
                    raise AssertionError("Unknown semantic failure was swallowed")
        finally:
            globals()["mechanics_experiment"] = original_mechanics
        for sentinel in (AssertionError("explicit assertion"), _checkpoint.NumericalFault("INVALID_INPUT", "explicit known check failure"),
                         RuntimeError("explicit runtime"), ValueError("explicit value")):
            def failed_check():
                raise sentinel
            globals()["source_self_check"] = failed_check
            sys.argv = ["iv53.py", "--self-check"]
            try:
                run()
            except (AssertionError, RuntimeError, ValueError) as error:
                assert error is sentinel
            else:
                raise AssertionError("Explicit check failure was swallowed")
    finally:
        globals()["source_self_check"] = saved_local
        for module, check in saved_checks:
            module.source_self_check = check
        sys.argv, sys.stdin = saved_argv, saved_stdin


if __name__ == "__main__":
    run()
