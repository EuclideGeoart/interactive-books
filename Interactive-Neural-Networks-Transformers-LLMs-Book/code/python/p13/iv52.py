"""IV52 — Language-Model Training Steps and Batches; SOURCE ONLY, UNRUN.

Two genuine EOS-off tokenizers and one initial old forward per selected document
supply every training operand. Only U[2,5] and bias[5] change. Post-update losses
use the actual saved fixed Y, finite readout and old direct distribution.
Keep the eleven-file relative closure listed in B_PYTHON_NOTES.md. No import or
query runs a check. --self-check is an explicit, separately invoked local leaf.
"""
from copy import deepcopy
import importlib.util
from pathlib import Path
import numpy as np

_spec = importlib.util.spec_from_file_location(
    "_p13_iv52_training", Path(__file__).resolve().with_name("training_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent training_reference.py")
_training = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_training)
DEFAULT_IV52 = _training.DEFAULT_IV52


def derive_iv52(state):
    """Full ordered detached IV52 record; complete raw28 replacement, no defaults."""
    try:
        return _derive_iv52(state)
    except _training.KNOWN_FAULTS as error:
        return dict(status="unavailable", code=error.code, reason=str(error))


def _derive_iv52(state):
    tokenized = _training.tokenize_training_documents(state)
    raw, documents = tokenized["state"], (tokenized["docA"], tokenized["docB"])
    trace, tensors, tokenizer_outputs = _training.TrainingTrace(), [], {}
    class_ids = list(_training.ALL_IDS[:3 + raw["merges"]])
    V = len(class_ids)
    texts = dict(
        docA=raw["docA"], docB=raw["docB"],
        trainingScope="Actual readout-only training of ten U weights and five biases. The old embedding, causal attention, RoPE, normalization and 2x3x2 FFN stay fixed at actual defaults. No full Transformer backpropagation is claimed.",
        tokenizerPolicy="Two actual IV51 document-helper calls reuse the full old EOS-off IV39 records with fixed corpus abab. Append exactly one explicit EOS per document; no normalization, lookup substitute or retokenization.",
        batchPolicy="Batch size 1 selects A; 2 selects A then B. Both raw documents and all four masks validate and both tokenizers run. Each selected document has its own old B=1 forward with positions restarting at zero; no arbitrary packed-mask decoder is claimed.",
        objectivePolicy="The first piece is given. Score every selected real shifted target, including EOS, with its requested 0/1 loss mask. Sum mask*NLL in A then B position order and divide once by the total included targets. Unused raw mask slots create no row.",
        gradientPolicy="Active logit derivatives are mask*(P-indicator)/N. Inactive five-class slots have structural zero gradients without invented probabilities. Contract all fifteen parameter gradients from the actual saved old Y and probabilities.",
        updatePolicy="One simultaneous SGD update from the same old gradient vector. Unused Adam m/v stay zero and tAdam stays 0; completedUpdates becomes 1." if raw["optimizer"] == 0 else "One simultaneous Adam update from zero moments; tAdam becomes 1. Bias corrections are computed once; epsilon is outside sqrt. Eta 0 may preserve weights while moments and counters change.",
        postPolicy="Actual old Y is independent of U/bias. Recompute finite updated affine readout, old directDistribution and factored NLL on that same Y. No second full forward or reuse of readout-dependent cache evidence; no raw bound check or clipping of updated weights.",
        numericCoherence="Public helpers validate numeric structure and finite domains, not encoder origin or objective identity. The wrapper supplies actual old Y and same-evaluation probabilities/classes/targets/masks and retains their complete witnesses.",
        lossChangePolicy="A real update can increase, decrease or preserve this masked objective. These values are computed from the supplied authored toy data, not a generated learning curve or a monotonicity promise.",
        provenance="Authored raw a/b documents, fixed authored tokenizer corpus abab, deterministic old model defaults; no random stream, external corpus, pretrained model or hidden history.",
        modelVocabulary=[f"compact row {row}: public ID {identifier}" for row, identifier in enumerate(class_ids)],
    )
    numeric = {key: raw[key] for key in tuple(DEFAULT_IV52)[2:]}
    trace.add("setup", "Declare actual isolated readout-only training", "two EOS-off tokenizers; one EOS/doc; selected inputs=sequence[:-1]; targets=sequence[1:]; train U[2,5] and bias[5]",
              "All own descriptors precede captured value reads; both string types and every numeric domain precede A then B text semantics. Initial bounds are separate from finite derived weights.",
              numeric, dict(byteBound=2, tokenizerCalls=2, appendedEOS=2, classCount=V, trainableParameters=15, fixedEncoder=1))

    def save_integer(identifier, axis, values, provenance):
        tensors.append(_training._packing._token.tensor(identifier, axis, np.array(values, dtype=np.int32), provenance))

    def save_float(identifier, shape, axes, values, provenance):
        tensors.append(_training._tiny._component.tensor(identifier, shape, axes, values, provenance))

    def save_scoped(records, prefix, provenance):
        for original in records:
            record = deepcopy(original)
            record["id"] = f"{prefix}_{original['id']}"
            record["provenance"] = provenance + original["provenance"]
            tensors.append(record)

    def copy_steps(steps, prefix):
        for step in steps:
            trace.add(f"{prefix}_{step['id']}", step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])

    for d, doc in enumerate(documents):
        prefix = "docA" if d == 0 else "docB"
        old = doc["record"]
        copy_steps(old["steps"], prefix)
        save_scoped(old["tensors"], prefix, f"Actual {prefix} IV39 call; fixed corpus abab, EOS off. ")
        for key in ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"):
            tokenizer_outputs[f"{prefix}_{key}"] = old["outputs"][key]
        for key, value in old["texts"].items():
            texts[f"{prefix}_{key}"] = deepcopy(value)
        trace.add(f"{prefix}_append_eos", f"{prefix}: append exactly one EOS", "sequenceIDs=[...actual EOS-off TargetIDs,512]",
                  "The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.",
                  dict(docID=d, contentTokens=len(doc["contentIDs"]), tokenizerEOS=old["outputs"]["eos"]),
                  dict(eosPosition=len(doc["contentIDs"]), eosID=_training._packing.EOS, sequenceTokens=len(doc["sequenceIDs"])))
        save_integer(f"{prefix}_ContentIDs", "ContentPosition", doc["contentIDs"], "Actual old EOS-off TargetIDs, copied without lookup or retokenization.")
        save_integer(f"{prefix}_SequenceIDs", "DocumentPosition", doc["sequenceIDs"], "Actual content IDs followed by exactly one explicit EOS512.")
    save_integer("ActiveIDs", "Class", class_ids, "Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.")
    selected_rows, count_inputs, count_outputs, valid_targets = [], dict(batchSize=raw["batchSize"]), {}, 0
    for d in range(raw["batchSize"]):
        doc = documents[d]
        masks = [raw["mA0"], raw["mA1"]] if d == 0 else [raw["mB0"], raw["mB1"]]
        for t in range(len(doc["contentIDs"])):
            r = len(selected_rows)
            input_id, target_id, mask = int(doc["sequenceIDs"][t]), int(doc["sequenceIDs"][t + 1]), masks[t]
            if target_id not in class_ids:
                raise _training.NumericalFault("INVALID_INPUT", "Every shifted target must be an active model class.")
            target_row = class_ids.index(target_id)
            selected_rows.append(dict(docID=d, position=t, inputID=input_id, targetID=target_id, targetRow=target_row, mask=mask))
            count_inputs.update({f"docID{r}": d, f"position{r}": t, f"inputID{r}": input_id, f"targetID{r}": target_id, f"targetRow{r}": target_row, f"mask{r}": mask})
            valid_targets += mask
            count_outputs[f"running{r}"] = valid_targets
    if valid_targets == 0:
        raise _training.NumericalFault("UNAVAILABLE", "No selected real target has mask 1; the masked mean is undefined.")
    count_outputs.update(predictionRows=len(selected_rows), validTargets=valid_targets)
    trace.add("count", "Count selected real target masks before neural work", "N starts at 0; visit selected docs A then B and positions ascending; running_r=previous+mask_r",
              "Both documents were tokenized already. Unselected B and unused mask slots create no neural row or denominator term. N=0 is unavailable before any full forward or update.", count_inputs, count_outputs)
    for identifier, key in (("RowDocIDs", "docID"), ("RowPositions", "position"), ("InputIDs", "inputID"), ("TargetIDs", "targetID"), ("TargetRows", "targetRow"), ("RequestedMask", "mask")):
        save_integer(identifier, "PredictionRow", [row[key] for row in selected_rows], "Selected real shifted rows in document then ascending position order; no padding or unselected document rows.")
    initial_theta = [numeric[key] for key in _training.PARAMETER_KEYS]
    optimizer_before = dict(theta=initial_theta, m=[0]*15, v=[0]*15, tAdam=0, completedUpdates=0)
    parameters = {**_training._tiny.NUMERIC_DEFAULTS, "merges": raw["merges"], **dict(zip(_training.PARAMETER_KEYS, initial_theta))}
    forwards = []
    for d in range(raw["batchSize"]):
        saved, prefix = _training._tiny.tiny_trace(), "forwardA" if d == 0 else "forwardB"
        result = _training._tiny.forward_tiny(parameters, documents[d]["sequenceIDs"][:-1].tolist(), saved)
        forwards.append(dict(prefix=prefix, result=result, frames=len(saved.steps)))
        for step in saved.steps:
            label, equation, explanation = _training.old_forward_prose(step)
            trace.add(f"{prefix}_{step['id']}", label, equation, explanation, step["inputs"], step["outputs"])
        save_scoped(result["tensors"], prefix, f"Actual isolated {prefix} at initial weights; positions restart at zero. ")
    gradient_rows, before_rows, after_rows = [], [], []

    def loss_row(row, distribution, previous_sum, identifier):
        doc_id, position, target_id, target_row, mask = (row[key] for key in ("docID", "position", "targetID", "targetRow", "mask"))
        maximum, target_logit = distribution["max"], distribution["logits"][target_row]
        probability = distribution["probabilities"][target_row]
        gap = _training.finite(maximum - target_logit, "target gap")
        nll = _training.finite(gap + distribution["logS"], "target NLL")
        weighted_nll = _training.finite(mask * nll, "masked NLL")
        loss_sum = _training.finite(previous_sum + weighted_nll, "masked loss running sum")
        trace.add(identifier, f"Score document {doc_id}, position {position}", "gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=previousSum+weightedNLL",
                  "Keep even a masked row’s genuine distribution and NLL. Factored finite NLL avoids probability clipping and rounded LSE subtraction; accumulate A then B in position order.",
                  dict(docID=doc_id, position=position, targetID=target_id, targetRow=target_row, mask=mask, max=maximum, targetLogit=target_logit, logS=distribution["logS"], probability=probability, previousSum=previous_sum),
                  dict(gap=gap, nll=nll, weightedNLL=weighted_nll, lossSum=loss_sum))
        return dict(docID=doc_id, position=position, targetID=target_id, targetRow=target_row, mask=mask, max=maximum, targetLogit=target_logit, probability=probability, gap=gap, nll=nll, weightedNLL=weighted_nll, previousSum=previous_sum, lossSum=loss_sum)

    loss_sum_before = 0.0
    for row in selected_rows:
        forward = forwards[row["docID"]]
        features = next(record["values"] for record in forward["result"]["tensors"] if record["id"] == "Y")
        y = features[row["position"] * 2:row["position"] * 2 + 2]
        distribution = forward["result"]["rows"][row["position"]]
        loss = loss_row(row, distribution, loss_sum_before, f"{forward['prefix']}_loss_{row['position']}")
        before_rows.append(loss)
        loss_sum_before = loss["lossSum"]
        gradient_rows.append(dict(y=y, probabilities=distribution["probabilities"], targetID=row["targetID"], mask=row["mask"]))
    mean_before = _training.finite(loss_sum_before / valid_targets, "mean NLL before")
    trace.add("before_mean", "Reduce the genuine masked objective before the update", "meanNLLBefore=lossSumBefore/validTargets",
              "One total token denominator, not a mean of document means. Every selected document was fully evaluated even when all its rows have mask zero.",
              dict(lossSumBefore=loss_sum_before, validTargets=valid_targets), dict(meanNLLBefore=mean_before))
    gradients = _training.readout_gradients(gradient_rows, class_ids, trace, "gradient")
    optimizer_after = _training.optimizer_update(optimizer_before, gradients["gradient"], {key: raw[key] for key in ("eta", "optimizer", "beta1", "beta2", "epsilon")}, trace, "optimizer")
    loss_sum_after, post_readout_rows = 0.0, 0
    for r, row in enumerate(selected_rows):
        prefix = f"post{'A' if row['docID'] == 0 else 'B'}_{row['position']}"
        result = _training.finite_readout(gradient_rows[r]["y"], optimizer_after["theta"], class_ids, trace, prefix)
        post_readout_rows += 1
        save_scoped(result["tensors"], prefix, f"Actual {prefix} updated readout on saved initial Y, not another encoder forward. ")
        loss = loss_row(row, result, loss_sum_after, f"{prefix}_loss")
        after_rows.append(loss)
        loss_sum_after = loss["lossSum"]
    mean_after = _training.finite(loss_sum_after / valid_targets, "mean NLL after")
    loss_change = _training.finite(mean_after - mean_before, "loss change")
    trace.add("after_mean", "Reduce the genuine masked objective after the update", "meanNLLAfter=lossSumAfter/validTargets; lossChange=meanNLLAfter-meanNLLBefore",
              "The actual new parameters supply every updated logit. A positive lossChange is a valid result; no decrease is forced.",
              dict(lossSumAfter=loss_sum_after, validTargets=valid_targets, meanNLLBefore=mean_before), dict(meanNLLAfter=mean_after, lossChange=loss_change))
    R = len(selected_rows)
    for phase, rows in (("Before", before_rows), ("After", after_rows)):
        for suffix, key in (("Max", "max"), ("TargetLogits", "targetLogit"), ("TargetProbability", "probability"), ("Gap", "gap"), ("NLL", "nll"), ("WeightedNLL", "weightedNLL"), ("LossRunning", "lossSum")):
            save_float(f"{phase}{suffix}", [R], ["PredictionRow"], [row[key] for row in rows], "Actual saved phase-specific target/loss operands and ascending masked reduction; no display rounding.")
    save_float("dLogits", [R, 5], ["PredictionRow", "ModelRow"], gradients["rowGradients"], "Active mask*(P-indicator)/N from actual initial distributions; inactive structural zeros, no inactive P.")
    save_float("dU", [2, 5], ["D", "ModelRow"], gradients["dU"], "Immediate document/position-ascending sums of actual fixed Y times dLogits.")
    save_float("db", [5], ["ModelRow"], gradients["db"], "Document/position-ascending sums of actual dLogits, including inactive zeros.")
    save_float("Gradient", [15], ["Parameter"], gradients["gradient"], "Ordered u00..u04,u10..u14,b0..b4 analytic readout-only gradient.")
    for phase, saved_state in (("Before", optimizer_before), ("After", optimizer_after)):
        save_float(f"Theta{phase}", [15], ["Parameter"], saved_state["theta"], "Detached simultaneous optimizer parameters in TRAINABLE_KEYS order.")
        save_float(f"M{phase}", [15], ["Parameter"], saved_state["m"], "Actual first moments; unused SGD moments are zero.")
        save_float(f"V{phase}", [15], ["Parameter"], saved_state["v"], "Actual nonnegative second moments; unused SGD moments are zero.")
        save_integer(f"Counters{phase}", "Counter", [saved_state["tAdam"], saved_state["completedUpdates"]], "Ordered Adam-only tAdam, global completedUpdates; no update on an unavailable objective.")
    save_float("UAfter", [2, 5], ["D", "ModelRow"], optimizer_after["theta"][:10], "Actual updated finite readout matrix; no raw-editor clamp.")
    save_float("BiasAfter", [5], ["ModelRow"], optimizer_after["theta"][10:], "Actual updated finite biases; may exceed initial raw bounds.")
    trace.add("finish", "Disclose actual calls and state counters", "fullForwardCalls=batchSize; postReadoutRows=predictionRows; completedUpdates=1",
              "Both complete tokenizer records, every selected full forward and every updated direct distribution are preserved. No hidden cache, fabricated inactive probability, full-model gradient or second full-forward claim.",
              dict(tokenizerFrames=sum(len(doc["record"]["steps"]) for doc in documents), forwardFrames=sum(forward["frames"] for forward in forwards), predictionRows=R, optimizer=raw["optimizer"]),
              dict(tokenizerCalls=2, appendedEOS=2, fullForwardCalls=len(forwards), postReadoutRows=post_readout_rows, validTargets=valid_targets, completedUpdates=optimizer_after["completedUpdates"], tAdam=optimizer_after["tAdam"]))
    if len(trace.steps) > 441:
        raise _training.NumericalFault("UNSUPPORTED_SIZE", "IV52 supports at most 441 complete trace frames.")
    outputs = dict(meanNLLBefore=mean_before, meanNLLAfter=mean_after, validTargets=valid_targets, completedUpdates=optimizer_after["completedUpdates"],
                   lossSumBefore=loss_sum_before, lossSumAfter=loss_sum_after, lossChange=loss_change, merges=raw["merges"], batchSize=raw["batchSize"], classCount=V, byteBound=2,
                   tokenizerCalls=2, appendedEOS=2, fullForwardCalls=len(forwards), postReadoutRows=post_readout_rows, predictionRows=R, trainableParameters=15, fixedEncoder=1,
                   tAdam=optimizer_after["tAdam"], frames=len(trace.steps), tensorCount=len(tensors), docAContentTokens=len(documents[0]["contentIDs"]), docBContentTokens=len(documents[1]["contentIDs"]))
    outputs.update(tokenizer_outputs)
    for step in trace.steps:
        for key, value in step["outputs"].items():
            outputs[f"{step['id']}_{key}"] = value
    return deepcopy(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))


def source_self_check():
    """DEFERRED public-record/CLI leaf; no other source check leaf is called."""
    assert __debug__, "Deferred checks require assertions enabled."
    default = derive_iv52(dict(DEFAULT_IV52))
    assert list(default) == ["status", "outputs", "steps", "tensors", "texts"]
    summary_keys = ["meanNLLBefore", "meanNLLAfter", "validTargets", "completedUpdates", "lossSumBefore", "lossSumAfter", "lossChange", "merges", "batchSize", "classCount", "byteBound", "tokenizerCalls", "appendedEOS", "fullForwardCalls", "postReadoutRows", "predictionRows", "trainableParameters", "fixedEncoder", "tAdam", "frames", "tensorCount", "docAContentTokens", "docBContentTokens"]
    tokenizer_keys = ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal")
    for prefix in ("docA", "docB"):
        summary_keys.extend(f"{prefix}_{key}" for key in tokenizer_keys)
    text_keys = ["docA", "docB", "trainingScope", "tokenizerPolicy", "batchPolicy", "objectivePolicy", "gradientPolicy", "updatePolicy", "postPolicy", "numericCoherence", "lossChangePolicy", "provenance", "modelVocabulary"]
    old_text_keys = ("corpus", "input", "corpusDecoded", "decoded", "corpusLabels", "corpusExpansions", "targetLabels", "targetExpansions", "ruleLabels", "ruleExpansions", "trainingStop")
    for prefix in ("docA", "docB"):
        text_keys.extend(f"{prefix}_{key}" for key in old_text_keys)
    assert len(summary_keys) == 45 and list(default["texts"]) == text_keys and len(text_keys) == 35
    for patch, frames, tensor_count, output_count in (
        ({}, 217, 211, 817),
        (dict(optimizer=1), 217, 211, 973),
        (dict(batchSize=1), 145, 143, 554),
        (dict(docA="aa", docB="bb", merges=2), 441, 271, 1683),
        (dict(docA="aa", docB="bb", merges=2, optimizer=1), 441, 271, 1839),
    ):
        record = derive_iv52({**DEFAULT_IV52, **patch})
        assert record["status"] == "defined" and list(record) == list(default)
        assert list(record["outputs"])[:45] == summary_keys and list(record["texts"]) == text_keys
        assert len(record["steps"]) == record["outputs"]["frames"] == frames
        assert len(record["tensors"]) == record["outputs"]["tensorCount"] == tensor_count
        if output_count is not None:
            assert len(record["outputs"]) == output_count
        assert record["outputs"]["fullForwardCalls"] == patch.get("batchSize", 2)
        assert record["outputs"]["postReadoutRows"] == record["outputs"]["predictionRows"]
        assert record["outputs"]["completedUpdates"] == 1
        aliases = []
        assert len({step["id"] for step in record["steps"]}) == frames
        for step in record["steps"]:
            assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
            for key, value in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                aliases.append(alias)
                assert record["outputs"][alias] == value
        assert len(aliases) == len(set(aliases)) and list(record["outputs"])[45:] == aliases
        assert len({item["id"] for item in record["tensors"]}) == tensor_count
        for item in record["tensors"]:
            assert list(item) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
            assert len(item["shape"]) == len(item["axes"]) and len(set(item["axes"])) == len(item["axes"])
            assert all(type(d) is int and 1 <= d <= 64 for d in item["shape"])
            assert _training.math.prod(item["shape"]) == len(item["values"]) <= 4096
            assert item["provenance"] and item["dtype"] in ("int32", "float64", "bool")
            assert item["precision"] == (0 if item["dtype"] == "int32" else 8)
            assert all(type(value) is (int if item["dtype"] == "int32" else bool if item["dtype"] == "bool" else float) for value in item["values"])
        cells = {item["id"]: item for item in record["tensors"]}
        for phase in ("Before", "After"):
            assert cells[f"Counters{phase}"]["dtype"] == "int32"
            assert cells[f"Counters{phase}"]["shape"] == [2] and cells[f"Counters{phase}"]["axes"] == ["Counter"]
        assert cells["CountersBefore"]["values"] == [0, 0]
        assert cells["CountersAfter"]["values"] == [patch.get("optimizer", 0), 1]
        theta, gradient = cells["ThetaBefore"]["values"], cells["Gradient"]["values"]
        assert cells["UAfter"]["values"] + cells["BiasAfter"]["values"] == cells["ThetaAfter"]["values"]
        if patch.get("optimizer", 0) == 0:
            assert cells["ThetaAfter"]["values"] == [old - 0.1*g for old, g in zip(theta, gradient)]
            assert cells["MAfter"]["values"] == cells["VAfter"]["values"] == [0]*15
        if patch.get("merges", 0) == 0:
            for k in (3, 4, 8, 9, 13, 14):
                assert gradient[k] == cells["MAfter"]["values"][k] == cells["VAfter"]["values"][k] == 0
            for r in range(record["outputs"]["predictionRows"]):
                assert cells["dLogits"]["values"][5*r+3:5*r+5] == [0, 0]
        if patch.get("batchSize", 2) == 1:
            assert not any(item["id"].startswith(("forwardB_", "postB_")) for item in record["tensors"])
            assert cells["RowDocIDs"]["values"] == [0]
        # Recompare complete retained old records, not just three-field projections.
        tokenized = _training.tokenize_training_documents({**DEFAULT_IV52, **patch})
        for prefix in ("docA", "docB"):
            old = tokenized[prefix]["record"]
            scoped = [step for step in record["steps"] if step["id"].startswith(prefix + "_") and step["id"] != prefix + "_append_eos"]
            assert scoped == [{**deepcopy(step), "id": f"{prefix}_{step['id']}"} for step in old["steps"]]
            expected_tensors = [{**deepcopy(item), "id": f"{prefix}_{item['id']}", "provenance": f"Actual {prefix} IV39 call; fixed corpus abab, EOS off. {item['provenance']}"} for item in old["tensors"]]
            assert [cells[item["id"]] for item in expected_tensors] == expected_tensors
            assert cells[f"{prefix}_SequenceIDs"]["values"] == tokenized[prefix]["contentIDs"].tolist() + [512]
            assert record["outputs"][f"{prefix}_eos"] == 0 and record["outputs"][f"{prefix}_byteBound"] == 24
            for key in old_text_keys:
                assert record["texts"][f"{prefix}_{key}"] == old["texts"][key]
            d = 0 if prefix == "docA" else 1
            if d >= patch.get("batchSize", 2):
                continue
            forward_prefix = "forwardB" if d else "forwardA"
            parameters = {**_training._tiny.NUMERIC_DEFAULTS, "merges": patch.get("merges", 0),
                          **{key: patch.get(key, DEFAULT_IV52[key]) for key in _training.PARAMETER_KEYS}}
            saved = _training._tiny.tiny_trace()
            forward = _training._tiny.forward_tiny(parameters, tokenized[prefix]["contentIDs"].tolist(), saved)
            inherited = deepcopy(saved.steps)
            expected_steps = []
            for step in saved.steps:
                label, equation, explanation = _training.old_forward_prose(step)
                expected_steps.append(dict(id=f"{forward_prefix}_{step['id']}", label=label, equation=equation,
                                           explanation=explanation, inputs=deepcopy(step["inputs"]), outputs=deepcopy(step["outputs"])))
            actual_steps = [step for step in record["steps"] if step["id"].startswith(forward_prefix + "_") and not step["id"].startswith(forward_prefix + "_loss_")]
            assert actual_steps == expected_steps and saved.steps == inherited
            assert expected_steps[0]["label"] == "Gather observed token at position 0"
            assert inherited[0]["label"] == "Gather embedding for observed token 0"
            # All 57 tensors retain every field, including axes/precision/provenance.
            expected_tensors = [{**deepcopy(item), "id": f"{forward_prefix}_{item['id']}",
                                 "provenance": f"Actual isolated {forward_prefix} at initial weights; positions restart at zero. {item['provenance']}"}
                                for item in forward["tensors"]]
            assert len(expected_tensors) == 57
            assert [item for item in record["tensors"] if item["id"].startswith(forward_prefix + "_")] == expected_tensors
            features = next(item["values"] for item in forward["tensors"] if item["id"] == "Y")
            for t in range(forward["T"]):
                post_prefix = f"post{'B' if d else 'A'}_{t}"
                post_trace = _training.TrainingTrace()
                post = _training.finite_readout(features[2*t:2*t+2], cells["ThetaAfter"]["values"], forward["classIDs"], post_trace, post_prefix)
                assert [step for step in record["steps"] if step["id"].startswith(post_prefix + "_") and step["id"] != post_prefix + "_loss"] == post_trace.steps
                expected_post = [{**deepcopy(item), "id": f"{post_prefix}_{item['id']}",
                                  "provenance": f"Actual {post_prefix} updated readout on saved initial Y, not another encoder forward. {item['provenance']}"}
                                 for item in post["tensors"]]
                assert len(expected_post) == 11
                assert [item for item in record["tensors"] if item["id"].startswith(post_prefix + "_")] == expected_post

    # Token mean at unequal lengths: reconstruct the same scalar-ordered loss sum.
    unequal = derive_iv52({**DEFAULT_IV52, "docB": "aa"})
    cells = {item["id"]: item for item in unequal["tensors"]}
    assert cells["RowDocIDs"]["values"] == [0, 1, 1] and cells["RowPositions"]["values"] == [0, 0, 1]
    assert unequal["outputs"]["validTargets"] == 3
    for phase in ("Before", "After"):
        running = 0.0
        for value in cells[f"{phase}WeightedNLL"]["values"]:
            running = running + value
        assert unequal["outputs"][f"lossSum{phase}"] == running
        assert unequal["outputs"][f"meanNLL{phase}"] == running / 3
    masked = derive_iv52({**DEFAULT_IV52, "docB": "aa", "mB0": 0, "mB1": 0})
    masked_cells = {item["id"]: item for item in masked["tensors"]}
    assert masked["outputs"]["fullForwardCalls"] == 2 and masked["outputs"]["postReadoutRows"] == 3
    assert masked_cells["BeforeWeightedNLL"]["values"][1:] == [0, 0]
    assert all(value == 0 for value in masked_cells["dLogits"]["values"][5:])
    assert masked["outputs"]["meanNLLBefore"] == derive_iv52({**DEFAULT_IV52, "batchSize": 1})["outputs"]["meanNLLBefore"]

    # Preserved independent paper's valid SGD counterexample; no monotonicity rule.
    counterexample = {**DEFAULT_IV52, "docB": "aa", "eta": 1, "mB1": 0,
                      **{key: 0 for key in _training.PARAMETER_KEYS}, "b0": 1, "b1": -4, "b2": -1}
    increased = derive_iv52(counterexample)
    assert increased["status"] == "defined" and increased["outputs"]["meanNLLAfter"] > increased["outputs"]["meanNLLBefore"]
    increased_cells = {item["id"]: item for item in increased["tensors"]}
    assert increased_cells["BiasAfter"]["values"][1] < -4
    assert increased_cells["BeforeWeightedNLL"]["values"][2] == 0
    assert increased["outputs"]["fullForwardCalls"] == 2 and increased["outputs"]["postReadoutRows"] == 3
    zero_eta = derive_iv52({**DEFAULT_IV52, "optimizer": 1, "eta": 0})
    cells = {item["id"]: item for item in zero_eta["tensors"]}
    assert cells["ThetaBefore"]["values"] == cells["ThetaAfter"]["values"]
    assert any(cells["MAfter"]["values"]) and any(cells["VAfter"]["values"])
    assert cells["CountersAfter"]["values"] == [1, 1]
    assert zero_eta["outputs"]["meanNLLBefore"] == zero_eta["outputs"]["meanNLLAfter"]

    raw = dict(DEFAULT_IV52)
    fresh = derive_iv52(raw)
    default["tensors"][0]["values"][0] = -999
    default["steps"][0]["inputs"]["eta"] = -999
    default["texts"]["modelVocabulary"][0] = "changed"
    assert raw == dict(DEFAULT_IV52) and derive_iv52(raw) == fresh
    for value in (None, [], {**DEFAULT_IV52, "extra": 0}, {key: value for key, value in DEFAULT_IV52.items() if key != "mB1"}):
        assert derive_iv52(value)["code"] == "INVALID_INPUT"
    for patch, code, reason in (
        (dict(docA="", docB=None, eta=float("nan")), "INVALID_INPUT", "docB must be an actual string, without coercion."),
        (dict(docA="\ud800", mB1=2), "INVALID_INPUT", "mB1 must be numeric 0 or 1."),
        (dict(batchSize=1, docB="é"), "UNAVAILABLE", "docB: only raw a/b letters are supported; no trimming or normalization is performed."),
        (dict(merges=10**1000), "INVALID_INPUT", "merges must be an integer from 0 to 2."),
        (dict(batchSize=3), "INVALID_INPUT", "batchSize must be 1 or 2."),
        (dict(b0=-5), "INVALID_INPUT", "b0 must be between -4 and 4."),
        (dict(beta1=1), "INVALID_INPUT", "beta1 must be at least 0 and less than 1."),
        (dict(mA0=True), "NONFINITE", "mA0 must be an actual finite number."),
        (dict(docA="aaa\ud800"), "UNSUPPORTED_SIZE", "docA: more than 2 UTF-16 units necessarily exceeds this 2-byte field."),
        (dict(docA="\ud800"), "INVALID_INPUT", "docA: Unpaired high surrogate at UTF-16 offset 0."),
        (dict(docA="🦊"), "UNSUPPORTED_SIZE", "docA: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly."),
        (dict(docA="€"), "UNSUPPORTED_SIZE", "docA: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly."),
        (dict(docA="é"), "UNAVAILABLE", "docA: only raw a/b letters are supported; no trimming or normalization is performed."),
        (dict(docA="", docB="aaa"), "UNAVAILABLE", "docA: provide a nonempty document; its first content piece is given."),
        (dict(mA0=0, mB0=0), "UNAVAILABLE", "No selected real target has mask 1; the masked mean is undefined."),
        (dict(batchSize=1, mA0=0), "UNAVAILABLE", "No selected real target has mask 1; the masked mean is undefined."),
    ):
        result = derive_iv52({**DEFAULT_IV52, **patch})
        assert list(result) == ["status", "code", "reason"] and result == dict(status="unavailable", code=code, reason=reason)

    # N=0 must precede any neural call, even with unused A1/unselected B masks1.
    original_forward = _training._tiny.forward_tiny
    def unexpected_forward(*args):
        raise RuntimeError("unknown IV52 forward sentinel")
    try:
        _training._tiny.forward_tiny = unexpected_forward
        assert derive_iv52({**DEFAULT_IV52, "batchSize": 1, "mA0": 0})["code"] == "UNAVAILABLE"
        try:
            derive_iv52(dict(DEFAULT_IV52))
        except RuntimeError as error:
            assert str(error) == "unknown IV52 forward sentinel"
        else:
            raise AssertionError("Unknown implementation failure became an unavailable record")
    finally:
        _training._tiny.forward_tiny = original_forward

    # Exercise the actual CLI dispatcher without a subprocess or another check leaf.
    from contextlib import redirect_stdout
    from io import StringIO
    import sys
    cli = _training._packing
    saved_argv, saved_stdin = sys.argv, sys.stdin
    default_json = cli.json.dumps(dict(DEFAULT_IV52))
    queries = [(None, None, fresh), ("-", default_json, fresh), (default_json, None, fresh), ("{}", None, derive_iv52({}))]
    queries.extend(("-", bad, None) for bad in ('{"docA":"a","docA":"b"}', '{"extra":{"x":1,"x":2}}', 'NaN', 'Infinity', '-Infinity', '{', '9' * 5000))
    def forbidden_check():
        raise AssertionError("Query invoked a check leaf")
    check_modules = (_training, cli, cli._iv39, cli._iv39._bpe, _training._tiny, _training._tiny._bpe, _training._choice)
    saved_checks = [(module, module.source_self_check) for module in check_modules]
    try:
        for module, _ in saved_checks:
            module.source_self_check = forbidden_check
        for query, stdin_json, expected in queries:
            sys.argv = ["iv52.py"] + ([] if query is None else [query])
            sys.stdin = StringIO(default_json if stdin_json is None else stdin_json)
            stream = StringIO()
            with redirect_stdout(stream):
                cli.run(derive_iv52, DEFAULT_IV52, forbidden_check)
            result = cli.json.loads(stream.getvalue())
            if expected is None:
                assert result["status"] == "unavailable" and result["code"] == "INVALID_INPUT"
            else:
                assert result == expected
        def unexpected_query(_):
            raise ValueError("Unknown query ValueError must escape parser catches")
        sys.argv = ["iv52.py"]
        try:
            cli.run(unexpected_query, DEFAULT_IV52, forbidden_check)
        except ValueError as error:
            assert str(error) == "Unknown query ValueError must escape parser catches"
        else:
            raise AssertionError("Query failure was converted by parsing catches")
        def explicit_sentinel():
            raise AssertionError("Explicit check sentinel must escape query catches")
        sys.argv = ["iv52.py", "--self-check"]
        try:
            cli.run(derive_iv52, DEFAULT_IV52, explicit_sentinel)
        except AssertionError as error:
            assert str(error) == "Explicit check sentinel must escape query catches"
        else:
            raise AssertionError("Explicit leaf failure was swallowed")
    finally:
        for module, check in saved_checks:
            module.source_self_check = check
        sys.argv, sys.stdin = saved_argv, saved_stdin


def gradient_source_self_check():
    """DEFERRED conditional V3 leaf; same finite readout, never raw perturb guards.

    Fixed prior RN/4ULP premises and budgets: B_GRADIENT_DERIVATION.md and the
    independent D source witness. This checks their conditional inequality; it
    does not certify those premises or call any other source's check leaf.
    """
    assert __debug__, "Deferred checks require assertions enabled."
    u, h = 2**-53, 2**-12
    R, G = 8192*u, 32768*u
    for patch in ({}, dict(merges=2), dict(u00=2, u11=-2, b0=4, b2=-4)):
        record = derive_iv52({**DEFAULT_IV52, **patch})
        cells = {item["id"]: item["values"] for item in record["tensors"]}
        features = [cells["forwardA_Y"], cells["forwardB_Y"]]
        theta, ids, gradient = cells["ThetaBefore"], cells["ActiveIDs"], cells["Gradient"]
        assert record["outputs"]["validTargets"] == 2 and len(gradient) == 15
        assert all(len(y) == 2 and all(_training.math.isfinite(value) and abs(value) < 3 for value in y) for y in features)
        target_row = ids.index(512)
        assert target_row == 2
        def objective(weights):
            total = 0.0
            for d, y in enumerate(features):
                distribution = _training.finite_readout(y, weights, ids, _training.TrainingTrace(), f"fd{d}")
                gap = _training.finite(distribution["max"] - distribution["logits"][target_row], "target gap")
                nll = _training.finite(gap + distribution["logS"], "target NLL")
                total = _training.finite(total + nll, "masked loss running sum")
            return _training.finite(total / 2, "mean NLL")
        assert objective(theta[:]) == record["outputs"]["meanNLLBefore"]
        for k in range(15):
            plus, minus = theta[:], theta[:]
            plus[k], minus[k] = theta[k] + h, theta[k] - h
            assert plus[k] != theta[k] and minus[k] != theta[k]
            assert plus[k] - theta[k] == theta[k] - minus[k] == h and plus[k] - minus[k] == 2*h
            central = (objective(plus) - objective(minus)) / (2*h)
            active = k % 5 < len(ids)
            M3 = (27/4 if k < 10 else 1/4) if active else 0
            budget = M3*h*h/6 + 2*R/h + G
            assert _training.math.isfinite(central) and abs(gradient[k] - central) <= budget
            if not active:
                assert gradient[k] == central == 0


if __name__ == "__main__":
    _training._packing.run(derive_iv52, DEFAULT_IV52, source_self_check)
