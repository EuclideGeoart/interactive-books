"""IV-51 integer/bool packing mechanics; authored under the execution hold.

Reuse TWO actual IV-39 EOS-off calls. The old manual UTF codec, BPE decisions,
integer traces, tensors and prose remain available in each returned old record.
No neural model, native-codec answer, objective or training is computed here.
"""
import argparse
from copy import deepcopy
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import MappingProxyType
import numpy as np

_path = Path(__file__).resolve().parents[1] / "p09" / "iv39.py"
_spec = importlib.util.spec_from_file_location("_p13_packing_iv39", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load IV-39 source: {_path}")
_iv39 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_iv39)
_token = _iv39._bpe._token
NumericalFault = _token.NumericalFault
guarded = _token.guarded
EOS = _token.EOS
PAD = 768
DEFAULT_IV51 = MappingProxyType(dict(docA="ab", docB="ba", merges=0, blockSize=6,
                                    isolate=1, m0=1, m1=1, m2=1, m3=1, m4=1))


def integer(value, low, high, label):
    """Actual JSON-number types only; finite huge ints fail domain, not finiteness."""
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    # Compare Python ints before int/float conversion, including arbitrary precision.
    if value < low or value > high or int(value) != value:
        reason = ("merges must be an integer from 0 to 2." if label == "merges" else
                  "blockSize must be 3 or 6." if label == "blockSize" else
                  f"{label} must be numeric 0 or 1.")
        raise NumericalFault("INVALID_INPUT", reason)
    return int(value)


def packing_state(state):
    """Own field names first, BOTH string types, ALL numeric fields, then semantics."""
    if type(state) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if any(type(key) is not str for key in state) or set(state) != set(DEFAULT_IV51):
        raise NumericalFault("INVALID_INPUT", "state must have exactly docA, docB, merges, blockSize, isolate, m0, m1, m2, m3, m4 as own fields.")
    for field in ("docA", "docB"):
        if type(state[field]) is not str:
            raise NumericalFault("INVALID_INPUT", f"{field} must be an actual string, without coercion.")
    result = dict(docA=state["docA"], docB=state["docB"])
    for field in tuple(DEFAULT_IV51)[2:]:
        low, high = (0, 2) if field == "merges" else (3, 6) if field == "blockSize" else (0, 1)
        value = integer(state[field], low, high, field)
        if field == "blockSize" and value not in (3, 6):
            raise NumericalFault("INVALID_INPUT", "blockSize must be 3 or 6.")
        result[field] = value
    return result


def _tokenize_document(text, merges, field):
    """Outer two-unit bound precedes strict old codec; inspect actual old bytes/IDs."""
    if _token.utf16_length(text) > 2:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{field}: more than 2 UTF-16 units necessarily exceeds this 2-byte field.")
    record = _iv39.derive_iv39(dict(corpus="abab", text=text, merges=merges, eos=0))
    if record["status"] == "unavailable":
        raise NumericalFault(record["code"], f"{field}: {record['reason']}")
    source_bytes = next(tensor["values"] for tensor in record["tensors"] if tensor["id"] == "SourceBytes") if text else []
    if len(source_bytes) > 2:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{field}: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.")
    if any(character not in "ab" for character in text):
        raise NumericalFault("UNAVAILABLE", f"{field}: only raw a/b letters are supported; no trimming or normalization is performed.")
    if not text:
        raise NumericalFault("UNAVAILABLE", f"{field}: provide a nonempty document; its first content piece is given.")
    ids = next(tensor["values"] for tensor in record["tensors"] if tensor["id"] == "TargetIDs")
    content = np.array(ids, dtype=np.int32)
    # EOS was disabled in the actual tokenizer and is appended exactly once here.
    sequence = np.concatenate((content, np.array([EOS], dtype=np.int32)))
    return dict(record=deepcopy(record), contentIDs=content, sequenceIDs=sequence)


def tokenize_documents(state):
    """Validate raw10, then A and B; return real old records and int32 sequences."""
    state = packing_state(state)
    doc_a = _tokenize_document(state["docA"], state["merges"], "docA")
    doc_b = _tokenize_document(state["docB"], state["merges"], "docB")
    return dict(state=state, docA=doc_a, docB=doc_b)


def pack_arrays(tokenized):
    """Build six physical slots, chunk permissions and five shifted target rows.

    Private input is the actual tokenize_documents result, not untrusted IDs.
    Every new counter/ID array is int32; permission and loss gates are bool.
    """
    state = tokenized["state"]
    width, isolate = state["blockSize"], state["isolate"]
    chunks = 6 // width
    sequences = (tokenized["docA"]["sequenceIDs"], tokenized["docB"]["sequenceIDs"])
    count = sum(len(sequence) for sequence in sequences)
    slots = np.full(6, PAD, dtype=np.int32)
    doc_ids = np.full(6, -1, dtype=np.int32)
    doc_positions = np.full(6, -1, dtype=np.int32)
    global_indices = np.arange(6, dtype=np.int32)
    chunk_ids = np.array([index // width for index in range(6)], dtype=np.int32)
    chunk_positions = np.array([index % width for index in range(6)], dtype=np.int32)
    valid = np.zeros(6, dtype=np.bool_)
    offset = 0
    for doc_id, sequence in enumerate(sequences):
        for position, identifier in enumerate(sequence):
            slots[offset] = identifier
            doc_ids[offset], doc_positions[offset], valid[offset] = doc_id, position, True
            offset += 1
    positions = np.full(6, -1, dtype=np.int32)
    for index in range(6):
        if valid[index]:
            positions[index] = doc_positions[index] if isolate else chunk_positions[index]
    allowed = np.zeros((chunks, width, width), dtype=np.bool_)
    for chunk in range(chunks):
        for query in range(width):
            q = chunk * width + query
            for key in range(width):
                k = chunk * width + key
                allowed[chunk, query, key] = bool(valid[q] and valid[k] and key <= query
                                                 and (not isolate or doc_ids[q] == doc_ids[k]))
    requested = np.array([state[f"m{index}"] for index in range(5)], dtype=np.int32)
    input_valid, target_valid = valid[:-1].copy(), valid[1:].copy()
    same_chunk = np.array([chunk_ids[i] == chunk_ids[i + 1] for i in range(5)], dtype=np.bool_)
    same_doc = np.array([doc_ids[i] == doc_ids[i + 1] for i in range(5)], dtype=np.bool_)
    isolation_gate = np.array([not isolate or value for value in same_doc], dtype=np.bool_)
    valid_targets_running = np.zeros(5, dtype=np.int32)
    structural = np.zeros(5, dtype=np.bool_)
    effective = np.zeros(5, dtype=np.bool_)
    active_ids = np.array([97, 98, EOS, 256, 257][:3 + state["merges"]], dtype=np.int32)
    target_rows = np.full(5, -1, dtype=np.int32)
    allowed_cells, valid_targets = 0, 0
    # Both reductions preserve the declared ascending row-major order.
    for chunk in range(chunks):
        for query in range(width):
            for key in range(width):
                allowed_cells += int(allowed[chunk, query, key])
    for i in range(5):
        structural[i] = bool(input_valid[i] and target_valid[i] and same_chunk[i]
                             and (isolation_gate[i]))
        effective[i] = bool(requested[i] and structural[i])
        valid_targets += int(effective[i])
        valid_targets_running[i] = valid_targets
        if target_valid[i]:
            target_rows[i] = active_ids.tolist().index(int(slots[i + 1]))
    return dict(slots=slots.reshape(chunks, width).copy(), globalIndices=global_indices,
                docIDs=doc_ids, docPositions=doc_positions, chunkIDs=chunk_ids,
                chunkPositions=chunk_positions, positionIDs=positions, valid=valid,
                allowed=allowed, activeIDs=active_ids, requestedMask=requested,
                inputValid=input_valid, targetValid=target_valid, sameChunk=same_chunk,
                sameDoc=same_doc, isolationGate=isolation_gate, structuralMask=structural, effectiveMask=effective,
                targetRows=target_rows, validTargetsRunning=valid_targets_running, packedTokens=count, paddingSlots=6-count,
                allowedCells=allowed_cells, validTargets=valid_targets)


def _json_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _json_constant(value):
    raise ValueError(f"Invalid JSON constant: {value}")


_JSON_INT = int


def _json_integer(token):
    return -0.0 if token == "-0" else _JSON_INT(token)


def run(derive, defaults, self_check):
    """No args/defaults, complete JSON replacement or '-' stdin; checks explicit."""
    parser = argparse.ArgumentParser(description=derive.__doc__)
    parser.add_argument("state", nargs="?")
    parser.add_argument("--self-check", action="store_true")
    args = parser.parse_args()
    if args.self_check:
        if args.state is not None:
            parser.error("--self-check cannot be combined with a state query")
        self_check()  # Outside query handling: assertion/unknown errors propagate.
        return
    try:
        if args.state is None:
            state = dict(defaults)
        else:
            raw = sys.stdin.read() if args.state == "-" else args.state
            state = json.loads(raw, object_pairs_hook=_json_object,
                               parse_constant=_json_constant, parse_int=_json_integer)
    except (ValueError, OSError) as error:
        result = dict(status="unavailable", code="INVALID_INPUT", reason=str(error))
    else:
        # Parsing alone is caught above; unknown implementation failures stay errors.
        result = derive(state)
    print(json.dumps(result, allow_nan=False, ensure_ascii=False, separators=(",", ":")))


def source_self_check():
    """DEFERRED explicit mechanics leaf; never calls an old or new check leaf."""
    assert __debug__, "Run later checks with assertions enabled."
    for merges, width, isolate, expected_slots, allowed, mask in (
        (0, 6, 1, [97, 98, 512, 98, 97, 512], 12, [1, 1, 0, 1, 1]),
        (0, 6, 0, [97, 98, 512, 98, 97, 512], 21, [1, 1, 1, 1, 1]),
        (0, 3, 0, [97, 98, 512, 98, 97, 512], 12, [1, 1, 0, 1, 1]),
        (1, 6, 1, [256, 512, 98, 97, 512, 768], 9, [1, 0, 1, 1, 0]),
        (2, 6, 0, [256, 512, 98, 97, 512, 768], 15, [1, 1, 1, 1, 0]),
        (2, 3, 1, [256, 512, 98, 97, 512, 768], 7, [1, 0, 0, 1, 0]),
        (1, 3, 0, [256, 512, 98, 97, 512, 768], 9, [1, 1, 0, 1, 0]),
    ):
        actual = pack_arrays(tokenize_documents({**DEFAULT_IV51, "merges": merges, "blockSize": width, "isolate": isolate}))
        assert actual["slots"].reshape(6).tolist() == expected_slots
        assert actual["allowedCells"] == allowed and actual["effectiveMask"].tolist() == mask
        assert actual["validTargets"] == sum(mask)
        for value in actual.values():
            if type(value) is np.ndarray:
                assert value.dtype in (np.dtype(np.int32), np.dtype(np.bool_))
    for patch, code in ((dict(merges=10**1000), "INVALID_INPUT"),
                        (dict(m4=True), "NONFINITE"), (dict(docB=None, merges=float("nan")), "INVALID_INPUT"),
                        (dict(docA="\ud800", m4=2), "INVALID_INPUT"),
                        (dict(docA="aaa\ud800"), "UNSUPPORTED_SIZE"),
                        (dict(docA="\ud800"), "INVALID_INPUT"), (dict(docA="🦊"), "UNSUPPORTED_SIZE"),
                        (dict(docA="é"), "UNAVAILABLE"), (dict(docA=""), "UNAVAILABLE")):
        result = guarded(tokenize_documents)({**DEFAULT_IV51, **patch})
        assert result["status"] == "unavailable" and result["code"] == code
    zero = pack_arrays(tokenize_documents({**DEFAULT_IV51, **{f"m{i}": 0 for i in range(5)}}))
    assert zero["validTargets"] == 0

    class HostileDict(dict):
        def __iter__(self):
            raise AssertionError("Raw guard must reject before iteration")

        def __getitem__(self, key):
            raise AssertionError("Raw guard must reject before item access")

    # A proxy may wrap hostile user code; only an exact dict is public raw state.
    for raw in (HostileDict(DEFAULT_IV51), MappingProxyType(HostileDict(DEFAULT_IV51)),
                MappingProxyType(dict(DEFAULT_IV51))):
        rejected = guarded(tokenize_documents)(raw)
        assert rejected == dict(status="unavailable", code="INVALID_INPUT",
                                reason="state must be a plain object.")
