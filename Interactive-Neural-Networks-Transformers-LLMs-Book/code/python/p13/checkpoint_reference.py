"""IV53 actual checkpoint mechanics — SOURCE ONLY; ALL EXECUTION UNRUN.

The owner-adopted pure codec binds compiled context, not authentic execution
origin. The complete public binder follows the parent's explicit source adoption.
Only adjacent training_reference is loaded; no TS, oracle or answer imports.
"""
from copy import deepcopy
import importlib.util
import json
import math
from pathlib import Path
import struct
from types import MappingProxyType
import numpy as np

_spec = importlib.util.spec_from_file_location(
    "_iv53_training", Path(__file__).resolve().with_name("training_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent training_reference.py")
_training = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_training)
NumericalFault = _training.NumericalFault
KNOWN_FAULTS = _training.KNOWN_FAULTS
DEFAULT_IV53 = MappingProxyType(dict(seed=0, split=1, mode=0, eta=0.1, optimizer=1))
CHECKPOINT_IDENTITIES = MappingProxyType(dict(
    model="iv53:tiny-b1-d2-h1-ffn3-default-encoder-v1",
    data="iv53:a,b:abab-bpe-lex-v1:merges0:eos-off+512:position0:classes97,98,512:target512:mask1:b1-v1",
    operation="iv53:binary64-separate-rn:class-ascending:gradient-feature-order:adam-half-eps1e-8:lcg32-highbit-eager-prefetch-v1",
))
STATE_KEYS = ("theta", "m", "v", "tAdam", "completedUpdates", "rng", "order", "cursor", "epoch")
CONFIG_KEYS = ("eta", "optimizer", "beta1", "beta2", "epsilon")
FLOAT_CONFIG_KEYS = ("eta", "beta1", "beta2", "epsilon")
MAX_CHECKPOINT_UNITS = 8192


def raw_state(value):
    """Exact raw5; all finite-number types BEFORE any finite-domain check."""
    raw = _training._object(value, tuple(DEFAULT_IV53), "state")
    for key, number in raw.items():
        _number(number, key)
    domains = dict(seed=(0, 4294967295, "seed must be a uint32 integer."),
                   split=(1, 2, "split must be numeric 1 or 2."),
                   mode=(0, 3, "mode must be an integer from 0 to 3."),
                   eta=(0, 1, "eta must be between 0 and 1."),
                   optimizer=(0, 1, "optimizer must be numeric 0 or 1."))
    checked = {}
    for key, number in raw.items():
        low, high, reason = domains[key]
        # Compare unbounded Python integers BEFORE any binary64 conversion.
        if not low <= number <= high or (key != "eta" and int(number) != number):
            raise NumericalFault("INVALID_INPUT", reason)
        checked[key] = float(number) if key == "eta" else int(number)
    return checked


def optimizer_config(raw):
    checked = raw_state(raw)
    return dict(eta=checked["eta"], optimizer=checked["optimizer"], beta1=0.5, beta2=0.5, epsilon=1e-8)


def _number(value, label):
    """Integer domains are checked before converting Python's unbounded ints."""
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return value


def _dense(value, length, label):
    if type(value) is not list:
        raise NumericalFault("INVALID_INPUT", f"{label} must be a dense ordinary array.")
    if len(value) != length:
        raise NumericalFault("INVALID_INPUT", f"{label} requires exactly {length} entries.")
    return value[:]


def validate_config(value):
    raw = _training._object(value, CONFIG_KEYS, "config")
    for key, number in raw.items():
        _number(number, f"config.{key}")
    if not 0 <= raw["eta"] <= 1:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 1.")
    if raw["optimizer"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "optimizer must be numeric 0 or 1.")
    if raw["beta1"] != 0.5 or raw["beta2"] != 0.5 or raw["epsilon"] != 1e-8:
        raise NumericalFault("INVALID_INPUT", "IV53 requires beta1=beta2=0.5 and represented epsilon=1e-8.")
    return {key: int(number) if key == "optimizer" else float(number) for key, number in raw.items()}


def checkpoint_state(value, optimizer, remaining=0):
    """Detached nine-field structural state; no history or RNG/order guard.

    Counter/epoch bounds 0..3 reserve exactly the requested suffix. Python
    exact dict/list guards reject subclasses before reading any custom hooks.
    """
    _number(optimizer, "optimizer")
    _number(remaining, "remaining")
    if optimizer not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "optimizer must be numeric 0 or 1.")
    if not 0 <= remaining <= 3 or int(remaining) != remaining:
        raise NumericalFault("INVALID_INPUT", "remaining must be an integer from 0 to 3.")
    remaining = int(remaining)
    raw = _training._object(value, STATE_KEYS, "checkpointState")
    arrays = {key: _dense(raw[key], size, key)
              for key, size in (("theta", 15), ("m", 15), ("v", 15), ("order", 2))}
    checked = {}
    for key, entries in arrays.items():
        checked[key] = [(_number(number, f"{key}[{i}]") if key == "order"
                         else _training._numeric(number, f"{key}[{i}]"))
                        for i, number in enumerate(entries)]
    for key in ("tAdam", "completedUpdates", "rng", "cursor", "epoch"):
        _number(raw[key], key)
    for key in ("tAdam", "completedUpdates", "epoch"):
        number = raw[key]
        if not 0 <= number <= 3 or int(number) != number:
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer from 0 to 3.")
    if raw["completedUpdates"] + remaining > 3:
        raise NumericalFault("INVALID_INPUT", "completedUpdates must leave room for the requested remaining updates.")
    if any(number < 0 for number in checked["v"]):
        raise NumericalFault("INVALID_INPUT", "Every second moment v must be nonnegative.")
    if optimizer == 1 and raw["tAdam"] != raw["completedUpdates"]:
        raise NumericalFault("INVALID_INPUT", "Fixed Adam requires tAdam=completedUpdates.")
    if (raw["tAdam"] == 0 or optimizer == 0) and (any(number != 0 for number in checked["m"]) or any(number != 0 for number in checked["v"])):
        raise NumericalFault("INVALID_INPUT", "Zero Adam steps or SGD require zero m and v.")
    if optimizer == 0 and raw["tAdam"] != 0:
        raise NumericalFault("INVALID_INPUT", "SGD requires tAdam=0.")
    if not 0 <= raw["rng"] <= 4294967295 or int(raw["rng"]) != raw["rng"]:
        raise NumericalFault("INVALID_INPUT", "rng must be a uint32 integer.")
    if checked["order"] not in ([0, 1], [1, 0]):
        raise NumericalFault("INVALID_INPUT", "order must be exactly [0,1] or [1,0].")
    if raw["cursor"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "cursor must be numeric 0 or 1.")
    if raw["epoch"] + (raw["cursor"] + remaining) // 2 > 3:
        raise NumericalFault("INVALID_INPUT", "epoch must leave room for the requested remaining updates.")
    return dict(theta=checked["theta"], m=checked["m"], v=checked["v"],
                tAdam=int(raw["tAdam"]), completedUpdates=int(raw["completedUpdates"]), rng=int(raw["rng"]),
                order=[int(number) for number in checked["order"]], cursor=int(raw["cursor"]), epoch=int(raw["epoch"]))


def validate_state(value, config, remaining=0):
    """Internal training adapter; public codec uses checkpoint_state directly."""
    return checkpoint_state(value, validate_config(config)["optimizer"], remaining)


def draw_order(seed, trace, prefix):
    """One genuine high-bit LCG draw; exact integer arithmetic below 2^53."""
    _training._prefix(prefix)
    _number(seed, "rng")
    if not 0 <= seed <= 4294967295 or int(seed) != seed:
        raise NumericalFault("INVALID_INPUT", "rng must be a uint32 integer.")
    source = int(seed)
    multiplier, increment, modulus, high_divisor = 1664525, 1013904223, 4294967296, 2147483648
    product = multiplier * source
    summed = product + increment
    next_rng = summed % modulus
    bit = next_rng // high_divisor
    order = [0, 1] if bit == 0 else [1, 0]
    trace.add(prefix, "Advance the actual future RNG and prefetch an order",
              "product=1664525*rng; sum=product+1013904223; next=sum%4294967296; bit=floor(next/2147483648); order=bit0?[0,1]:[1,0]",
              "All integer operands/results are exact below 2^53. This explicit pedagogical LCG is not cryptographic and does not promise independent shuffles.",
              dict(rng=source, multiplier=multiplier, increment=increment, modulus=modulus, highDivisor=high_divisor),
              dict(product=product, sum=summed, next=next_rng, bit=bit, order0=order[0], order1=order[1]))
    return dict(rng=next_rng, order=order)


def initial_state(raw, trace):
    checked = raw_state(raw)
    draw = draw_order(checked["seed"], trace, "initial_rng")
    theta = np.array([_training._tiny.NUMERIC_DEFAULTS[key] for key in _training.PARAMETER_KEYS], dtype=np.float64)
    zeros = np.zeros(15, dtype=np.float64)
    state = checkpoint_state(dict(theta=theta.tolist(), m=zeros.tolist(), v=zeros.tolist(), tAdam=0, completedUpdates=0,
                                  rng=draw["rng"], order=draw["order"], cursor=0, epoch=0), checked["optimizer"], 3)
    high_bit = state["rng"] // 2147483648
    trace.add("initial_state", "Detach the common prefetched starting state",
              "theta=default U,bias; m=v=positive zeros; tAdam=completedUpdates=cursor=epoch=0; preserve actual prefetched RNG/order",
              "Baseline and interrupted runs each detach this identical actual starting state. Normal history relations hold here and are not decoder authenticity guards.",
              dict(seed=checked["seed"], rng=state["rng"], order0=state["order"][0], order1=state["order"][1]),
              dict(tAdam=state["tAdam"], completedUpdates=state["completedUpdates"], cursor=state["cursor"], epoch=state["epoch"],
                   normalCountRelation=int(state["completedUpdates"] == 2*state["epoch"] + state["cursor"]),
                   normalOrderRelation=int(state["order"][0] == high_bit and state["order"][1] == 1-high_bit)))
    return state


def encode_word(value):
    """One finite double → eight actual big-endian bytes → signed halves/hex."""
    number = _training._numeric(value, "word value")
    packed = struct.pack(">d", number)
    high, low = struct.unpack(">ii", packed)
    return dict(value=number, high=high, low=low, word=packed.hex())


def _word(value, label):
    if type(value) is not str or len(value) != 16 or any(char not in "0123456789abcdef" for char in value):
        raise NumericalFault("INVALID_INPUT", f"{label} must be exactly sixteen lowercase hexadecimal digits.")
    return value


def decode_word(word, label="word"):
    packed = bytes.fromhex(_word(word, label))
    high, low = struct.unpack(">ii", packed)
    value = struct.unpack(">d", packed)[0]
    _number(value, label)
    return dict(value=value, high=high, low=low, word=word)


def _config_frame(trace, phase, optimizer, values):
    inputs, outputs = dict(optimizer=optimizer), {}
    for key, entry in zip(FLOAT_CONFIG_KEYS, values):
        if phase == "encode":
            inputs[key] = entry["value"]
            outputs.update({key + "High": entry["high"], key + "Low": entry["low"]})
        else:
            inputs.update({key + "High": entry["high"], key + "Low": entry["low"]})
            outputs[key] = entry["value"]
    trace.add(phase + "_config", phase + ": four actual config words",
              "setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)" if phase == "encode" else "parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)",
              "Four genuine conversions in eta,beta1,beta2,epsilon order. Signed int32 halves are bit evidence, not overflowed unsigned tensor values.", inputs, outputs)


def _state_frames(trace, phase, values):
    for k in range(15):
        inputs, outputs = dict(k=k), {}
        for key, entries in zip(("theta", "m", "v"), values):
            entry = entries[k]
            if phase == "encode":
                inputs[key] = entry["value"]
                outputs.update({key + "High": entry["high"], key + "Low": entry["low"]})
            else:
                inputs.update({key + "High": entry["high"], key + "Low": entry["low"]})
                outputs[key] = entry["value"]
        trace.add(f"{phase}_parameter_{k}", f"{phase}: all three state words at parameter {k}",
                  "for theta,m,v: setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)" if phase == "encode" else "for theta,m,v: parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)",
                  "Three actual conversions per grouped parameter frame; all fifteen coordinates and all forty-five state values are retained, including signed zero.", inputs, outputs)


def encode_checkpoint(value, config, trace):
    """Adopted text/stateWords/configWords/bits inventory; 49 real conversions."""
    cfg = validate_config(config)
    state = checkpoint_state(value, cfg["optimizer"])
    config_values = [encode_word(cfg[key]) for key in FLOAT_CONFIG_KEYS]
    state_values = [[encode_word(number) for number in state[key]] for key in ("theta", "m", "v")]
    _config_frame(trace, "encode", cfg["optimizer"], config_values)
    _state_frames(trace, "encode", state_values)
    config_words = [entry["word"] for entry in config_values]
    vectors = [[entry["word"] for entry in entries] for entries in state_values]
    record = [1, *CHECKPOINT_IDENTITIES.values(), [cfg["optimizer"], *config_words], *vectors,
              [state["tAdam"], state["completedUpdates"]],
              [state["rng"], *state["order"], state["cursor"], state["epoch"]]]
    text = json.dumps(record, ensure_ascii=True, separators=(",", ":"), allow_nan=False)
    if _training._packing._token.utf16_length(text) > MAX_CHECKPOINT_UNITS:
        raise NumericalFault("UNSUPPORTED_SIZE", "checkpoint text exceeds 8192 UTF-16 code units.")
    return dict(text=text, stateWords=[word for entries in vectors for word in entries], configWords=config_words,
                bits=[entry[half] for entries in [config_values, *state_values] for entry in entries for half in ("high", "low")])


def _reject_constant(value):
    raise ValueError(f"Nonstandard JSON constant: {value}")


def decode_checkpoint(text, config, trace, remaining=0):
    """Text only; validate ALL word syntax before decoding, publish frames last."""
    if type(text) is not str:
        raise NumericalFault("INVALID_INPUT", "checkpoint text must be an actual string.")
    if _training._packing._token.utf16_length(text) > MAX_CHECKPOINT_UNITS:
        raise NumericalFault("UNSUPPORTED_SIZE", "checkpoint text exceeds 8192 UTF-16 code units.")
    try:
        parsed = json.loads(text, parse_constant=_reject_constant)
    except ValueError as error:
        # Only the actual parse boundary handles known malformed-text failures.
        raise NumericalFault("INVALID_INPUT", "checkpoint text must contain exactly one standard JSON value.") from error
    root = _dense(parsed, 10, "checkpoint")
    config_slots = _dense(root[4], 5, "checkpoint.config")
    vectors = [_dense(root[slot], 15, f"checkpoint[{slot}]") for slot in (5, 6, 7)]
    counters = _dense(root[8], 2, "checkpoint.counters")
    iterator = _dense(root[9], 5, "checkpoint.iterator")
    if type(root[0]) not in (int, float) or root[0] != 1 or root[1:4] != list(CHECKPOINT_IDENTITIES.values()):
        raise NumericalFault("INVALID_INPUT", "checkpoint version and compiled model/data/operation identities must match.")
    expected = validate_config(config)
    optimizer = _number(config_slots[0], "checkpoint.config.optimizer")
    config_words = [_word(value, f"checkpoint.config[{i + 1}]") for i, value in enumerate(config_slots[1:])]
    state_words = [[_word(value, f"checkpoint[{a + 5}][{k}]") for k, value in enumerate(entries)] for a, entries in enumerate(vectors)]
    config_values = [decode_word(word, f"checkpoint.config[{i + 1}]") for i, word in enumerate(config_words)]
    # Compare with the ORIGINAL expected config, preserving the sign of zero.
    if optimizer != expected["optimizer"] or any(struct.pack(">d", entry["value"]) != struct.pack(">d", expected[key]) for key, entry in zip(FLOAT_CONFIG_KEYS, config_values)):
        raise NumericalFault("INVALID_INPUT", "checkpoint config must match the current experiment exactly, including float bits.")
    state_values = [[decode_word(word, f"checkpoint[{a + 5}][{k}]") for k, word in enumerate(entries)] for a, entries in enumerate(state_words)]
    state = checkpoint_state(dict(theta=[entry["value"] for entry in state_values[0]], m=[entry["value"] for entry in state_values[1]],
                                  v=[entry["value"] for entry in state_values[2]], tAdam=counters[0], completedUpdates=counters[1],
                                  rng=iterator[0], order=iterator[1:3], cursor=iterator[3], epoch=iterator[4]), expected["optimizer"], remaining)
    _config_frame(trace, "decode", optimizer, config_values)
    _state_frames(trace, "decode", state_values)
    return dict(state=state, stateWords=[word for entries in state_words for word in entries], configWords=config_words,
                bits=[entry[half] for entries in [config_values, *state_values] for entry in entries for half in ("high", "low")])


def fixed_context(trace):
    """Two genuine EOS-off tokenizers and two full old forwards, all retained.

    Current training_reference.old_forward_prose binds the complete old steps;
    none of the old 57-tensor forwards is cropped or regenerated from answers.
    """
    tokenized = _training.tokenize_training_documents(dict(_training.DEFAULT_IV52))
    documents = [tokenized["docA"], tokenized["docB"]]
    forwards, features = [], []
    for d, document in enumerate(documents):
        prefix = "docA" if d == 0 else "docB"
        for step in document["record"]["steps"]:
            trace.add(f"{prefix}_{step['id']}", step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
        trace.add(prefix + "_append_eos", prefix + ": append exactly one EOS",
                  "sequenceIDs=[...actual EOS-off TargetIDs,512]",
                  "The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.",
                  dict(docID=d, contentTokens=len(document["contentIDs"]), tokenizerEOS=document["record"]["outputs"]["eos"]),
                  dict(eosPosition=len(document["contentIDs"]), eosID=512, sequenceTokens=len(document["sequenceIDs"])))
    for d, document in enumerate(documents):
        prefix = "forwardA" if d == 0 else "forwardB"
        saved = _training._tiny.tiny_trace()
        result = _training._tiny.forward_tiny(dict(_training._tiny.NUMERIC_DEFAULTS), document["sequenceIDs"][:-1].tolist(), saved)
        for step in saved.steps:
            label, equation, explanation = _training.old_forward_prose(step)
            trace.add(f"{prefix}_{step['id']}", label, equation, explanation, step["inputs"], step["outputs"])
        actual_y = next(item["values"] for item in result["tensors"] if item["id"] == "Y")
        features.append(actual_y[:])
        forwards.append(dict(result=deepcopy(result), steps=deepcopy(saved.steps)))
    return dict(documents=deepcopy(documents), forwards=forwards, features=features, classIDs=list(_training.ALL_IDS[:3]))


def transition(state, context, config, trace, prefix):
    """Actual current-sample evaluation/update; commit only a detached next state."""
    _training._prefix(prefix)
    cfg = validate_config(config)
    before = checkpoint_state(state, cfg["optimizer"], 1)
    doc_id = before["order"][before["cursor"]]
    doc = context["documents"][doc_id]
    input_id, target_id = int(doc["sequenceIDs"][0]), int(doc["sequenceIDs"][1])
    target_row, mask, valid_targets = context["classIDs"].index(target_id), 1, 1
    y = context["features"][doc_id][:]
    trace_start = len(trace.steps)
    trace.add(prefix + "_select", "Select the actual current prefetched sample",
              "docID=order[cursor]; inputID=sequence[0]; targetID=sequence[1]; mask=1; N=1",
              "One real current sample, with the known appended EOS target. Neither a prediction nor a fabricated inactive probability selects data.",
              dict(completedUpdates=before["completedUpdates"], rng=before["rng"], order0=before["order"][0], order1=before["order"][1], cursor=before["cursor"], epoch=before["epoch"]),
              dict(docID=doc_id, inputID=input_id, targetID=target_id, targetRow=target_row, mask=mask, position=0, validTargets=valid_targets))
    distribution = _training.finite_readout(y, before["theta"], context["classIDs"], trace, prefix)
    maximum, target_logit, probability = distribution["max"], distribution["logits"][target_row], distribution["probabilities"][target_row]
    gap = _training.finite(maximum - target_logit, "target gap")
    nll = _training.finite(gap + distribution["logS"], "target NLL")
    weighted = _training.finite(mask * nll, "masked NLL")
    previous_sum = 0.0
    loss_sum = _training.finite(previous_sum + weighted, "masked loss sum")
    mean = _training.finite(loss_sum / valid_targets, "mean NLL")
    loss = dict(gap=gap, nll=nll, weightedNLL=weighted, lossSum=loss_sum, meanNLL=mean)
    trace.add(prefix + "_loss", "Score the selected sample BEFORE its update",
              "gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N",
              "The current genuine distribution supplies all operands. This is one pre-update loss, not a final-theta objective or a monotonic curve.",
              dict(docID=doc_id, position=0, targetID=target_id, targetRow=target_row, mask=mask, max=maximum, targetLogit=target_logit,
                   logS=distribution["logS"], probability=probability, previousSum=previous_sum, validTargets=valid_targets), loss)
    gradients = _training.readout_gradients([dict(y=y, probabilities=distribution["probabilities"][:], targetID=target_id, mask=mask)],
                                           context["classIDs"], trace, prefix + "_gradient")
    updated = _training.optimizer_update({key: deepcopy(before[key]) for key in STATE_KEYS[:5]}, gradients["gradient"], cfg, trace, prefix + "_optimizer")
    cursor_increment = before["cursor"] + 1
    wraps = cursor_increment == 2
    cursor, epoch, rng, order = cursor_increment, before["epoch"], before["rng"], before["order"][:]
    if wraps:
        cursor, epoch = 0, before["epoch"] + 1
        draw = draw_order(before["rng"], trace, prefix + "_rng")
        rng, order = draw["rng"], draw["order"]
    after = checkpoint_state(dict(**updated, rng=rng, order=order, cursor=cursor, epoch=epoch), cfg["optimizer"])
    high_bit, normal_count = rng // 2147483648, 2*epoch + cursor
    trace.add(prefix + "_advance", "Commit the optimizer and actual iterator transition",
              "cursorIncrement=cursor+1; if2: cursor=0,epoch=epoch+1,draw/prefetch now; else keep RNG/order/epoch",
              "The complete next state is published after successful numerical work. Normal history relations are reported, not enforced after a declared faulty recovery.",
              dict(cursor=before["cursor"], epoch=before["epoch"], rng=before["rng"], order0=before["order"][0], order1=before["order"][1], completedNew=updated["completedUpdates"], tNew=updated["tAdam"]),
              dict(cursorIncrement=cursor_increment, wraps=int(wraps), cursor=cursor, epoch=epoch, rng=rng, order0=order[0], order1=order[1],
                   completedUpdates=after["completedUpdates"], tAdam=after["tAdam"], highBit=high_bit, normalCount=normal_count,
                   normalCountRelation=int(after["completedUpdates"] == normal_count), normalOrderRelation=int(order[0] == high_bit and order[1] == 1-high_bit)))
    return dict(before=before, after=after, docID=doc_id, y=y, distribution=deepcopy(distribution),
                loss=loss, gradients=deepcopy(gradients), steps=deepcopy(trace.steps[trace_start:]))


def recover_state(decoded, raw, trace):
    """Apply ONLY the declared alteration AFTER valid decode, then validate it."""
    checked = raw_state(raw)
    before = checkpoint_state(decoded, checked["optimizer"], 3-checked["split"])
    after = deepcopy(before)
    if checked["mode"] == 1:
        after["m"], after["v"] = [0.0]*15, [0.0]*15
    elif checked["mode"] == 2:
        after["rng"] = checked["seed"]
    elif checked["mode"] == 3:
        after["cursor"] = 0
    after = checkpoint_state(after, checked["optimizer"], 3-checked["split"])
    trace.add("recovery", "Apply only the declared recovery intervention AFTER valid decode",
              "mode0: complete; mode1: m/v=positive zero; mode2: rng=raw seed; mode3: cursor=0",
              "Retain the original checkpoint text and decoded state. The transformed state passes the same structural guard; legal continuation state does not authenticate historical restoration.",
              dict(mode=checked["mode"], seed=checked["seed"], decodedRNG=before["rng"], decodedCursor=before["cursor"]),
              dict(resetMoments=int(checked["mode"] == 1), resetFutureRNG=int(checked["mode"] == 2), resetCursor=int(checked["mode"] == 3),
                   rng=after["rng"], cursor=after["cursor"], epoch=after["epoch"], tAdam=after["tAdam"], completedUpdates=after["completedUpdates"]))
    return after


def same_float(left, right):
    """Finite binary64 Object.is equivalent; comparison is not codec evidence."""
    return struct.pack(">d", left) == struct.pack(">d", right)


def compare_states(left, right):
    """Actual per-coordinate float BIT identity and discrete-field equality.

    This comparison performs no traced codec operation; it cannot be mistaken
    for a third checkpoint encode/decode or proof of deterministic backends.
    """
    result = {key: [same_float(a, b) for a, b in zip(left[key], right[key])]
              for key in ("theta", "m", "v")}
    result.update({key: left[key] == right[key] for key in STATE_KEYS[3:]})
    return result


def source_self_check():
    """Explicit DEFERRED mechanics leaf; no import/query calls this function."""
    assert __debug__, "Deferred checks require assertions enabled."
    trace = _training.TrainingTrace()
    first = draw_order(3, trace, "first")
    second = draw_order(first["rng"], trace, "second")
    assert first == dict(rng=1018897798, order=[0, 1])
    assert second == dict(rng=2365144877, order=[1, 0])
    high = draw_order(4294967295, trace, "high")
    assert high["rng"] == (1664525*4294967295+1013904223) % 4294967296
    assert trace.steps[-1]["outputs"]["sum"] < 2**53
    for number in (0.0, -0.0, 1.0, -1.0, float.fromhex("0x0.0000000000001p-1022"), float.fromhex("0x1.fffffffffffffp+1023")):
        encoded = encode_word(number)
        decoded = decode_word(encoded["word"])
        assert struct.pack(">d", decoded["value"]) == struct.pack(">d", number)
        assert struct.pack(">ii", decoded["high"], decoded["low"]).hex() == encoded["word"]
    assert encode_word(-0.0) == dict(value=-0.0, high=-2147483648, low=0, word="8000000000000000")
    cfg = optimizer_config(dict(DEFAULT_IV53))
    state = initial_state(dict(DEFAULT_IV53), _training.TrainingTrace())
    state["theta"][0], state["m"][0], state["v"][0] = -0.0, -0.0, -0.0
    encoded = encode_checkpoint(state, cfg, trace)
    decoded = decode_checkpoint(encoded["text"], cfg, trace, remaining=3)
    assert all(all(value) if type(value) is list else value for value in compare_states(state, decoded["state"]).values())
    assert len(encoded["configWords"]) == 4 and len(encoded["stateWords"]) == 45 and len(encoded["bits"]) == 98
    assert (decoded["stateWords"], decoded["configWords"], decoded["bits"]) == (encoded["stateWords"], encoded["configWords"], encoded["bits"])
    assert len([step for step in trace.steps if step["id"].startswith("encode_parameter_")]) == 15
    # Integer JSON spellings have VALUE semantics; bool is never an integer.
    array = json.loads(encoded["text"])
    array[0], array[4][0], array[8], array[9] = 1.0, 1.0, [0.0, 0.0], [state["rng"]*1.0, 0.0, 1.0, 0.0, 0.0]
    assert decode_checkpoint(json.dumps(array), cfg, _training.TrainingTrace())["state"]["rng"] == state["rng"]
    for key in DEFAULT_IV53:
        for value, code in ((True, "NONFINITE"), (float("nan"), "NONFINITE"), (10**1000, "INVALID_INPUT")):
            try:
                raw_state({**DEFAULT_IV53, key: value})
            except NumericalFault as error:
                assert error.code == code
            else:
                raise AssertionError("Invalid raw field accepted")
    try:
        raw_state({**DEFAULT_IV53, "seed": -1, "optimizer": True})
    except NumericalFault as error:
        assert error.code == "NONFINITE" and "optimizer" in str(error)
    else:
        raise AssertionError("Domains preceded all numeric guards")
    for text in ("{}", "[", "NaN", "9"*5000, " "*(MAX_CHECKPOINT_UNITS+1)):
        try:
            decode_checkpoint(text, cfg, _training.TrainingTrace())
        except NumericalFault as error:
            assert error.code in ("INVALID_INPUT", "UNSUPPORTED_SIZE")
        else:
            raise AssertionError("Malformed checkpoint accepted")
    for slot, patch in ((0, True), (1, "stale"), (4, [1, "0000000000000000", "3fe0000000000000", "3fe0000000000000", {}]),
                        (5, ["7ff0000000000000"]*15), (8, [True, 0]), (9, [10**1000, 0, 1, 0, 0])):
        array = json.loads(encoded["text"])
        array[slot] = patch
        try:
            decode_checkpoint(json.dumps(array), cfg, _training.TrainingTrace())
        except NumericalFault:
            pass
        else:
            raise AssertionError("Invalid checkpoint field accepted")
    negative_cfg = {**cfg, "eta": -0.0}
    encoded_negative = encode_checkpoint(state, negative_cfg, _training.TrainingTrace())
    try:
        decode_checkpoint(encoded_negative["text"], {**cfg, "eta": 0.0}, _training.TrainingTrace())
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT" and "including float bits" in str(error)
    else:
        raise AssertionError("Config signed-zero bits lost")
    # Legal fabricated continuation states are accepted without history checks.
    fabricated = {**state, "rng": 4294967295, "order": [0, 1], "cursor": 1, "epoch": 0, "tAdam": 2, "completedUpdates": 2}
    assert validate_state(fabricated, cfg, 1)["cursor"] == 1
    class HostileList(list):
        def __iter__(self):
            raise RuntimeError("Subclass must never be read")
    try:
        validate_state({**state, "order": HostileList([0, 1])}, cfg)
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT"
    else:
        raise AssertionError("Array subclass accepted")
    class ThrowingTrace:
        def add(self, *args):
            raise RuntimeError("Unknown trace sentinel")
    try:
        draw_order(0, ThrowingTrace(), "unknown")
    except RuntimeError as error:
        assert str(error) == "Unknown trace sentinel"
    else:
        raise AssertionError("Unknown observer failure swallowed")
    # UTF-16 units, not Python code points: malformed supplementary text hits
    # the same size guard as JS before any JSON syntax/schema work.
    try:
        decode_checkpoint("🦊"*4097, cfg, _training.TrainingTrace())
    except NumericalFault as error:
        assert error.code == "UNSUPPORTED_SIZE" and "UTF-16" in str(error)
    else:
        raise AssertionError("Non-BMP checkpoint budget used Python len")
    assert validate_state(state, cfg, 1.0) == validate_state(state, cfg, 1)
    assert validate_state(state, cfg, -0.0) == validate_state(state, cfg, 0)
    for remaining, code in ((True, "NONFINITE"), (float("nan"), "NONFINITE"), (10**1000, "INVALID_INPUT"), (1.5, "INVALID_INPUT")):
        try:
            validate_state(state, cfg, remaining)
        except NumericalFault as error:
            assert error.code == code
        else:
            raise AssertionError("Invalid integer-valued remaining accepted")
    # Adopted return/frame order and mixed-fault precedence, all DEFERRED.
    codec_trace = _training.TrainingTrace()
    saved = encode_checkpoint(state, negative_cfg, codec_trace)
    copy = decode_checkpoint(saved["text"], negative_cfg, codec_trace)
    assert list(saved) == ["text", "stateWords", "configWords", "bits"]
    assert list(copy) == ["state", "stateWords", "configWords", "bits"]
    assert [step["id"] for step in codec_trace.steps] == [f"{phase}_config" if k == -1 else f"{phase}_parameter_{k}" for phase in ("encode", "decode") for k in range(-1, 15)]
    assert saved["bits"][:2] == saved["bits"][8:10] == [-2147483648, 0]
    assert saved["stateWords"][0] == saved["stateWords"][15] == saved["stateWords"][30] == "8000000000000000"
    assert list(codec_trace.steps[0]["inputs"]) == ["optimizer", "eta", "beta1", "beta2", "epsilon"]
    assert list(codec_trace.steps[1]["outputs"]) == ["thetaHigh", "thetaLow", "mHigh", "mLow", "vHigh", "vLow"]
    assert list(codec_trace.steps[16]["outputs"]) == list(FLOAT_CONFIG_KEYS)
    assert all(list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"] for step in codec_trace.steps)

    def rejected(text, expected, code, reason, remaining=0):
        observer = _training.TrainingTrace()
        try:
            decode_checkpoint(text, expected, observer, remaining)
        except NumericalFault as error:
            assert error.code == code and str(error) == reason
            assert observer.steps == []  # Rejected decode publishes no frames.
        else:
            raise AssertionError("Mixed-fault checkpoint was accepted")

    rejected("🦊"*4097, {}, "UNSUPPORTED_SIZE", "checkpoint text exceeds 8192 UTF-16 code units.")
    rejected("[", {}, "INVALID_INPUT", "checkpoint text must contain exactly one standard JSON value.")
    rejected("[]", {}, "INVALID_INPUT", "checkpoint requires exactly 10 entries.")
    mixed = json.loads(saved["text"])
    mixed[4][1], mixed[7][14] = "7ff0000000000000", "bad"
    rejected(json.dumps(mixed), negative_cfg, "INVALID_INPUT", "checkpoint[7][14] must be exactly sixteen lowercase hexadecimal digits.")
    mixed = json.loads(saved["text"])
    mixed[4][1], mixed[4][4] = "0000000000000000", "7ff0000000000000"
    rejected(json.dumps(mixed), negative_cfg, "NONFINITE", "checkpoint.config[4] must be an actual finite number.")
    mixed = json.loads(saved["text"])
    mixed[4][1], mixed[5][0] = "0000000000000000", "7ff0000000000000"
    rejected(json.dumps(mixed), negative_cfg, "INVALID_INPUT", "checkpoint config must match the current experiment exactly, including float bits.")
    rejected(saved["text"], negative_cfg, "NONFINITE", "remaining must be an actual finite number.", True)
    headroom = {**state, "epoch": 3, "cursor": 0}
    assert checkpoint_state(headroom, 1.0, 1.0)["epoch"] == 3
    rejected(encode_checkpoint(headroom, cfg, _training.TrainingTrace())["text"], cfg,
             "INVALID_INPUT", "epoch must leave room for the requested remaining updates.", 2.0)
    for field in ("tAdam", "completedUpdates", "rng", "cursor", "epoch"):
        try:
            checkpoint_state({**state, field: 10**1000}, 1)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Huge integer structural field accepted")
