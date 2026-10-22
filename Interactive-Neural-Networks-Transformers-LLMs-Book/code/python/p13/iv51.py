"""IV-51 — Training Data, Packing and Causal Boundaries.

Two actual IV39 EOS-off tokenizers feed NumPy int32 slots and bool gates.
Keep this file, packing_reference.py and the three p09 sources in their relative
layout. No native codec, neural forward, objective or training supplies answers.
No import or query runs a check leaf. --self-check is explicit and deferred.
"""
from copy import deepcopy
import importlib.util
from pathlib import Path
import numpy as np

_spec = importlib.util.spec_from_file_location(
    "_p13_iv51_packing", Path(__file__).resolve().with_name("packing_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent packing_reference.py")
_packing = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_packing)
DEFAULT_IV51 = _packing.DEFAULT_IV51


@_packing.guarded
def derive_iv51(state):
    """Return the complete detached ordered integer/bool packing record."""
    tokenized = _packing.tokenize_documents(state)
    s, documents = tokenized["state"], (tokenized["docA"], tokenized["docB"])
    a = _packing.pack_arrays(tokenized)
    width, chunks = s["blockSize"], 6 // s["blockSize"]
    trace, tensors = _packing._token.TokenTrace(), []
    texts = dict(
        docA=s["docA"], docB=s["docB"],
        tokenizerPolicy="Two genuine IV39 calls, each with fixed corpus abab, requested merges and EOS off; both complete records are retained under docA_/docB_. No normalization, cropping or retokenization.",
        separatorPolicy="Append exactly one explicit EOS512 after each content stream. EOS is a real shifted target and does not itself forbid attention. PAD768 is physical storage only, outside the active classes.",
        contextPolicy="Isolation: allow only valid causal keys in the same chunk and document; positionID is document-local. Each document first piece is given." if s["isolate"] else "Concatenation: allow valid causal keys in the same chunk, including earlier documents; positionID is chunk-local. Within-chunk EOS to next-document first-piece targets may be included.",
        targetPolicy="Five physical pairs i to i+1 are always retained. Cross-chunk, PAD and (when isolated) cross-document pairs are structurally masked; requested masks can only remove rows. targetRow -1 is metadata and is never gathered.",
        paddingPolicy="PAD query and key permissions are all false storage policy. No softmax is called; incorrectly querying such a row would meet the old FULLY_MASKED_ROW condition.",
        objectivePolicy="Integer packing and boolean permissions only: no neural forward, probabilities, NLL, objective, gradients, optimizer or training is computed. All-zero masks give a valid packing record with validTargets=0; IV52 must separately reject an undefined all-masked mean.",
        provenance="Authored toy documents; fixed authored corpus abab. Exact int32 arithmetic and boolean predicates, no random stream or external corpus.",
        modelVocabulary=[f"compact row {row}: public ID {int(identifier)}" for row, identifier in enumerate(a["activeIDs"])],
    )
    trace.add("setup", "Declare the two-document packing policy", "slots=6; C=6/S; V=3+merges; two EOS-off tokenizers then two explicit EOS markers",
              "Validate all ten own data fields, both string types and all eight numeric domains before docA then docB Unicode/domain semantics. The tokenizer full-byte vocabulary differs from the restricted active classes.",
              {key: s[key] for key in tuple(DEFAULT_IV51)[2:]},
              dict(slots=6, chunks=chunks, classCount=len(a["activeIDs"]), byteBound=2,
                   tokenizerCalls=2, EOS=_packing.EOS, PAD=_packing.PAD))
    tokenizer_summary = {}
    for doc_id, doc in enumerate(documents):
        prefix = "docA" if doc_id == 0 else "docB"
        old = doc["record"]
        for step in old["steps"]:
            trace.add(f"{prefix}_{step['id']}", step["label"], step["equation"], step["explanation"],
                      step["inputs"], step["outputs"])
        for original in old["tensors"]:
            record = deepcopy(original)
            record["id"] = f"{prefix}_{original['id']}"
            record["provenance"] = f"Actual {prefix} IV39 call; fixed corpus abab, EOS off. {original['provenance']}"
            tensors.append(record)
        for key in ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges",
                    "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"):
            tokenizer_summary[f"{prefix}_{key}"] = old["outputs"][key]
        for key, value in old["texts"].items():
            texts[f"{prefix}_{key}"] = deepcopy(value)
        trace.add(f"{prefix}_append_eos", f"{prefix}: append one explicit document separator", "sequenceIDs=[...actual EOS-off TargetIDs,512]",
                  "The content IDs come from the genuine old tokenizer. Its EOS flag was zero; this separate append creates exactly one separator without retokenizing.",
                  dict(docID=doc_id, contentTokens=len(doc["contentIDs"]), tokenizerEOS=old["outputs"]["eos"]),
                  dict(eosPosition=len(doc["contentIDs"]), eosID=_packing.EOS, sequenceTokens=len(doc["sequenceIDs"])))

    def save(identifier, shape, axes, values, provenance):
        # Every source array is int32 or bool; JSON storage is explicitly flat.
        tensors.append(dict(id=identifier, shape=list(shape), axes=list(axes),
                            dtype="bool" if values.dtype == np.dtype(np.bool_) else "int32",
                            values=values.reshape(-1).tolist(), provenance=provenance, precision=0))

    save("ActiveIDs", [len(a["activeIDs"])], ["Class"], a["activeIDs"],
         "Restricted prediction-class public IDs; PAD excluded; not the full tokenizer vocabulary.")
    for prefix, doc in zip(("docA", "docB"), documents):
        save(f"{prefix}_ContentIDs", [len(doc["contentIDs"])], ["ContentPosition"], doc["contentIDs"],
             "Actual old EOS-off TargetIDs, copied without lookup or retokenization.")
        save(f"{prefix}_SequenceIDs", [len(doc["sequenceIDs"])], ["DocumentPosition"], doc["sequenceIDs"],
             "Actual content IDs followed by exactly one explicit EOS512.")
    slot_columns = dict(SlotIDs=a["slots"].reshape(6), SlotGlobalIndices=a["globalIndices"],
                        SlotDocIDs=a["docIDs"], SlotDocPositions=a["docPositions"],
                        SlotChunkIDs=a["chunkIDs"], SlotChunkPositions=a["chunkPositions"],
                        SlotPositionIDs=a["positionIDs"], SlotValid=a["valid"])
    for i in range(6):
        trace.add(f"slot_{i}", f"Store physical slot {i}", "chunkID=floor(i/S); chunkPosition=i%S; positionID=valid?(isolate?docPosition:chunkPosition):-1",
                  "Copy the complete concatenated document streams in row-major order, then fill only the physical tail with PAD. Document and position sentinels -1 never name a token or a gather row.",
                  dict(globalIndex=i, packedTokens=a["packedTokens"], blockSize=width, isolate=s["isolate"]),
                  dict(id=int(slot_columns["SlotIDs"][i]), docID=int(a["docIDs"][i]), docPosition=int(a["docPositions"][i]),
                       chunkID=int(a["chunkIDs"][i]), chunkPosition=int(a["chunkPositions"][i]),
                       positionID=int(a["positionIDs"][i]), valid=int(a["valid"][i])))
    for identifier, values in slot_columns.items():
        save(identifier, [chunks, width], ["Chunk", "Slot"], values,
             "Six physical slots, row-major; actual document/chunk identities and declared position policy.")
    allowed_running = 0
    for q in range(6):
        chunk, local_q = int(a["chunkIDs"][q]), int(a["chunkPositions"][q])
        inputs = dict(globalQuery=q, chunkID=chunk, queryPosition=local_q,
                      queryID=int(slot_columns["SlotIDs"][q]), queryDocID=int(a["docIDs"][q]),
                      queryValid=int(a["valid"][q]), isolate=s["isolate"])
        outputs, row_allowed = {}, 0
        for k in range(width):
            global_key = chunk * width + k
            same_doc = int(a["docIDs"][q] == a["docIDs"][global_key])
            permit = int(a["allowed"][chunk, local_q, k])
            inputs.update({f"key{k}GlobalIndex": global_key, f"key{k}Position": k,
                           f"key{k}ID": int(slot_columns["SlotIDs"][global_key]),
                           f"key{k}DocID": int(a["docIDs"][global_key]), f"key{k}Valid": int(a["valid"][global_key])})
            outputs.update({f"key{k}Causal": int(k <= local_q), f"key{k}SameDoc": same_doc,
                            f"key{k}IsolationGate": int(not s["isolate"] or same_doc), f"key{k}Allowed": permit})
            row_allowed += permit
        allowed_running += row_allowed
        outputs.update(rowAllowed=row_allowed, allowedRunning=allowed_running)
        trace.add(f"allowed_{q}", f"Save every key gate for global query {q}", "allowed=qValid AND kValid AND (localKey<=localQuery) AND (!isolate OR sameDoc)",
                  "One grouped row retains all S local key operands and results, including future, cross-document and PAD failures. Chunk membership is fixed by construction; no key outside this chunk is inspected.", inputs, outputs)
    save("Allowed", [chunks, width, width], ["Chunk", "Query", "Key"], a["allowed"],
         "Actual conjunction of both validity flags, local causality and the declared document gate. No attention probabilities computed.")
    metadata = (("ID", "SlotIDs"), ("DocID", "SlotDocIDs"), ("DocPosition", "SlotDocPositions"),
                ("ChunkID", "SlotChunkIDs"), ("ChunkPosition", "SlotChunkPositions"), ("PositionID", "SlotPositionIDs"))
    alignment = {}
    for name, column in metadata:
        alignment[f"Input{name}s"] = slot_columns[column][:-1].copy()
        alignment[f"Target{name}s"] = slot_columns[column][1:].copy()
    alignment.update(RequestedMask=a["requestedMask"], InputValid=a["inputValid"], TargetValid=a["targetValid"],
                     SameChunk=a["sameChunk"], SameDoc=a["sameDoc"], IsolationGate=a["isolationGate"],
                     StructuralMask=a["structuralMask"], EffectiveMask=a["effectiveMask"],
                     TargetRows=a["targetRows"], ValidTargetsRunning=a["validTargetsRunning"])
    for i in range(5):
        inputs = dict(row=i, inputGlobalIndex=i, targetGlobalIndex=i + 1, isolate=s["isolate"],
                      requestedMask=int(a["requestedMask"][i]))
        for name, column in metadata:
            inputs[f"input{name}"] = int(slot_columns[column][i])
            inputs[f"target{name}"] = int(slot_columns[column][i + 1])
        outputs = dict(inputValid=int(a["inputValid"][i]), targetValid=int(a["targetValid"][i]),
                       sameChunk=int(a["sameChunk"][i]), sameDoc=int(a["sameDoc"][i]),
                       isolationGate=int(a["isolationGate"][i]), structuralMask=int(a["structuralMask"][i]),
                       effectiveMask=int(a["effectiveMask"][i]), targetRow=int(a["targetRows"][i]),
                       validTargetsRunning=int(a["validTargetsRunning"][i]))
        trace.add(f"alignment_{i}", f"Align physical input {i} with target {i + 1}", "structural=inputValid*targetValid*sameChunk*isolationGate; effective=requestedMask*structural; running+=effective",
                  "Keep the actual outside-chunk or cross-document target ID visible even when excluded. EOS can be a real target. PAD has targetRow -1 metadata, never a gather. Requested masks cannot restore a structurally excluded pair.", inputs, outputs)
    for identifier, values in alignment.items():
        save(identifier, [5], ["PredictionRow"], values,
             "All five physical shifted pairs, including excluded rows; copied saved operands and exact gate products.")
    trace.add("counts", "Finish the actual ascending-order integer reductions", "packedTokens=len(Asequence)+len(Bsequence); paddingSlots=6-packedTokens; allowedCells=sum(Allowed); validTargets=sum(EffectiveMask)",
              "Both sums accumulate actual saved cell/row results in row-major or ascending prediction-row order. validTargets is a metadata count, not a computed objective.",
              dict(docASequenceTokens=len(documents[0]["sequenceIDs"]), docBSequenceTokens=len(documents[1]["sequenceIDs"]), physicalSlots=6, predictionRows=5),
              {key: a[key] for key in ("packedTokens", "paddingSlots", "allowedCells", "validTargets")})
    trace.add("finish", "Retain every old record and disclose the computation boundary", "tokenizerCalls=2; appendedEOS=2; neuralCalls=0; objectiveComputed=0",
              "All tensors and six-field steps from both actual old tokenizers remain inspectable with unique scopes; no issuance history, hidden state, prediction or training claim exists.",
              dict(tokenizerFrames=sum(len(doc["record"]["steps"]) for doc in documents),
                   tokenizerTensors=sum(len(doc["record"]["tensors"]) for doc in documents)),
              dict(tokenizerCalls=2, appendedEOS=2, neuralCalls=0, objectiveComputed=0))
    summary = dict(packedTokens=a["packedTokens"], paddingSlots=a["paddingSlots"], allowedCells=a["allowedCells"], validTargets=a["validTargets"],
                   merges=s["merges"], blockSize=width, isolate=s["isolate"], chunks=chunks, classCount=len(a["activeIDs"]),
                   byteBound=2, physicalSlots=6, predictionRows=5, tokenizerCalls=2, appendedEOS=2, neuralCalls=0, objectiveComputed=0,
                   docAContentTokens=len(documents[0]["contentIDs"]), docBContentTokens=len(documents[1]["contentIDs"]),
                   frames=len(trace.steps), tensorCount=len(tensors))
    summary.update(tokenizer_summary)
    return deepcopy(trace.result(summary, tensors, texts))


def source_self_check():
    """Deferred public-record assertions; no old/new check leaf is called."""
    assert __debug__, "Run later checks with assertions enabled."
    default = derive_iv51(dict(DEFAULT_IV51))
    assert list(default) == ["status", "outputs", "steps", "tensors", "texts"]
    summary_keys = ["packedTokens", "paddingSlots", "allowedCells", "validTargets", "merges", "blockSize", "isolate", "chunks", "classCount", "byteBound", "physicalSlots", "predictionRows", "tokenizerCalls", "appendedEOS", "neuralCalls", "objectiveComputed", "docAContentTokens", "docBContentTokens", "frames", "tensorCount"]
    for prefix in ("docA", "docB"):
        summary_keys.extend(f"{prefix}_{key}" for key in ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal"))
    assert list(default["outputs"])[:42] == summary_keys
    assert len(default["outputs"]) == 474 and len(default["texts"]) == 32
    for patch, frames, tensor_count, allowed, effective in (
        ({}, 62, 72, 12, [1, 1, 0, 1, 1]),
        (dict(docA="a", docB="b"), 56, 72, 6, [1, 0, 1, 0, 0]),
        (dict(isolate=0), 62, 72, 21, [1, 1, 1, 1, 1]),
        (dict(blockSize=3), 62, 72, 12, [1, 1, 0, 1, 1]),
        (dict(merges=1), 78, 94, 9, [1, 0, 1, 1, 0]),
        (dict(merges=2), 89, 110, 9, [1, 0, 1, 1, 0]),
        (dict(merges=2, blockSize=3), 89, 110, 7, [1, 0, 0, 1, 0]),
        (dict(merges=2, blockSize=3, isolate=0), 89, 110, 9, [1, 1, 0, 1, 0]),
        (dict(merges=2, docA="aa", docB="bb"), 92, 110, 12, [1, 1, 0, 1, 1]),
    ):
        record = derive_iv51({**DEFAULT_IV51, **patch})
        assert record["status"] == "defined"
        assert len(record["steps"]) == record["outputs"]["frames"] == frames
        assert len(record["tensors"]) == record["outputs"]["tensorCount"] == tensor_count
        assert record["outputs"]["allowedCells"] == allowed
        assert record["outputs"]["validTargets"] == sum(effective)
        tensors = {item["id"]: item for item in record["tensors"]}
        assert tensors["EffectiveMask"]["values"] == [bool(value) for value in effective]
        assert tensors["RequestedMask"]["dtype"] == "int32"
        assert tensors["Allowed"]["dtype"] == "bool"
        for item in record["tensors"]:
            assert list(item) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
            assert item["precision"] == 0 and item["dtype"] in ("int32", "bool")
            assert all(type(value) is (bool if item["dtype"] == "bool" else int) for value in item["values"])
        aliases = []
        for step in record["steps"]:
            assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
            for key, value in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                aliases.append(alias)
                assert type(value) is int and record["outputs"][alias] == value
        assert list(record["outputs"])[42:] == aliases
    merged = derive_iv51({**DEFAULT_IV51, "merges": 2, "blockSize": 3})
    cells = {item["id"]: item for item in merged["tensors"]}
    assert cells["SlotIDs"]["values"] == [256, 512, 98, 97, 512, 768]
    assert cells["TargetRows"]["values"] == [2, 1, 0, 2, -1]
    cut = next(step for step in merged["steps"] if step["id"] == "alignment_2")
    assert cut["outputs"]["sameDoc"] == 1 and cut["outputs"]["sameChunk"] == cut["outputs"]["effectiveMask"] == 0
    zero = derive_iv51({**DEFAULT_IV51, **{f"m{i}": 0 for i in range(5)}})
    assert zero["outputs"]["validTargets"] == 0 and zero["outputs"]["allowedCells"] == 12
    # Mutating a returned snapshot must not affect a later call or the raw state.
    raw = dict(DEFAULT_IV51)
    default["tensors"][0]["values"][0] = -999
    assert raw == dict(DEFAULT_IV51) and derive_iv51(raw)["tensors"][0]["values"][0] == 97
    for patch, code, reason in (
        (dict(docB=None, merges=float("nan")), "INVALID_INPUT", "docB must be an actual string, without coercion."),
        (dict(docA="\ud800", m4=2), "INVALID_INPUT", "m4 must be numeric 0 or 1."),
        (dict(merges=10**1000), "INVALID_INPUT", "merges must be an integer from 0 to 2."),
        (dict(blockSize=2), "INVALID_INPUT", "blockSize must be 3 or 6."),
        (dict(m0=True), "NONFINITE", "m0 must be an actual finite number."),
        (dict(docA="aaa\ud800"), "UNSUPPORTED_SIZE", "docA: more than 2 UTF-16 units necessarily exceeds this 2-byte field."),
        (dict(docA="\ud800"), "INVALID_INPUT", "docA: Unpaired high surrogate at UTF-16 offset 0."),
        (dict(docA="🦊"), "UNSUPPORTED_SIZE", "docA: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly."),
        (dict(docA="é"), "UNAVAILABLE", "docA: only raw a/b letters are supported; no trimming or normalization is performed."),
        (dict(docA="", docB="aaa"), "UNAVAILABLE", "docA: provide a nonempty document; its first content piece is given."),
    ):
        result = derive_iv51({**DEFAULT_IV51, **patch})
        assert list(result) == ["status", "code", "reason"]
        assert result == dict(status="unavailable", code=code, reason=reason)
    for raw in ('{"docA":"ab","docA":"ba"}', '{"extra":{"x":1,"x":2}}', 'NaN', 'Infinity', '-Infinity'):
        try:
            _packing.json.loads(raw, object_pairs_hook=_packing._json_object, parse_constant=_packing._json_constant)
        except ValueError:
            pass
        else:
            raise AssertionError("Strict JSON parser accepted duplicate keys or a non-JSON constant")


    original_pack = _packing.pack_arrays

    def fail_unexpectedly(_):
        raise RuntimeError("unexpected implementation failure")

    try:
        _packing.pack_arrays = fail_unexpectedly
        try:
            derive_iv51(dict(DEFAULT_IV51))
        except RuntimeError as error:
            assert str(error) == "unexpected implementation failure"
        else:
            raise AssertionError("Unknown error was converted to an unavailable record")
    finally:
        _packing.pack_arrays = original_pack


if __name__ == "__main__":
    _packing.run(derive_iv51, DEFAULT_IV51, source_self_check)
