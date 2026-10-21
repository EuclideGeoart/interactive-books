"""Canonical NumPy sampler mechanics for IV46/47, authored under the hold.

All scalar arithmetic is binary64 in the displayed order; arrays use real
float64/int32 storage. The readonly choice helper supplies the full stable
base distribution. No random-choice API or implicit self-check is used.
Full records follow the owner-adopted actual A inventory.
"""
import importlib.util
import json
from pathlib import Path
from types import MappingProxyType
import numpy as np

_path = Path(__file__).resolve().with_name("choice_reference.py")
_spec = importlib.util.spec_from_file_location("_p11_sampling_choice", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_choice = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_choice)
NumericalFault = _choice.NumericalFault
finite = _choice.finite
ALL_IDS = _choice.ALL_IDS
DEFAULT_IV46 = MappingProxyType(dict(V=3, z0=1, z1=0, z2=0, z3=0, z4=0,
                                     temperature=1, topK=3, topP=1, seed=0))
OPTION_FIELDS = ("temperature", "topK", "topP", "seed")


def sampling_options(options, V):
    """Exact built-in own fields, all domains in their signed raw order."""
    V = finite(V, "V")
    if not V.is_integer() or not 3 <= V <= 5:
        raise NumericalFault("INVALID_INPUT", "V must be an integer from 3 to 5.")
    V = int(V)
    if type(options) is not dict or any(type(key) is not str for key in options) or set(options) != set(OPTION_FIELDS):
        raise NumericalFault("INVALID_INPUT", "options requires exactly temperature,topK,topP,seed.")
    result = {}
    for key in OPTION_FIELDS:
        value = finite(options[key], key)
        valid = (0.25 <= value <= 4 if key == "temperature" else
                 value.is_integer() and 1 <= value <= V if key == "topK" else
                 0 < value <= 1 if key == "topP" else
                 value.is_integer() and 0 <= value <= 4294967295)
        if not valid:
            raise NumericalFault("INVALID_INPUT", f"{key} is outside its sampling domain.")
        result[key] = int(value) if key in ("topK", "seed") else value
    return result


def sampling_state(state):
    if type(state) is not dict or any(type(key) is not str for key in state) or set(state) != set(DEFAULT_IV46):
        raise NumericalFault("INVALID_INPUT", "Provide every IV46 own field and no extras.")
    logits = _choice.choice_state({key: state[key] for key in _choice.DEFAULT_IV45})
    options = sampling_options({key: state[key] for key in OPTION_FIELDS}, logits["V"])
    return {**logits, **options}


def rng_step(seed):
    """Exact Book III LCG; integer modulo models Math.imul then unsigned cast."""
    numeric = finite(seed, "seed")
    if not numeric.is_integer() or not 0 <= numeric <= 4294967295:
        raise NumericalFault("INVALID_INPUT", "seed must be an unsigned 32-bit integer.")
    initial = int(numeric)
    low_unsigned = (1664525 * initial) % 4294967296
    signed_low = low_unsigned if low_unsigned < 2147483648 else low_unsigned - 4294967296
    increment = 1013904223
    summed = signed_low + increment
    next_seed = summed % 4294967296
    uniform = next_seed / 4294967296
    return dict(seed=initial, signedProduct=signed_low, increment=increment,
                sum=summed, nextSeed=next_seed, uniform=uniform, drawCount=1)


def sample_next(logits, options, trace, prefix="sample"):
    """Actual stable filtering and one exact LCG draw, with full ordered evidence.

    Prefix, original array descriptor/length, options and domains precede all
    logit reads. Derived logits have no raw slider clipping. Every probability
    is computed here by Python, never borrowed from a TypeScript witness.
    """
    if type(prefix) is not str or not prefix:
        raise NumericalFault("INVALID_INPUT", "prefix must be an actual nonempty string.")
    _choice._dense(logits, "logits")
    V = len(logits)
    s = sampling_options(options, V)
    entries = logits.tolist() if type(logits) is np.ndarray else logits
    z = np.array([finite(value, f"logits[{c}]") for c, value in enumerate(entries)], dtype=np.float64)
    ids = np.array(ALL_IDS[:V], dtype=np.int32)
    scaled = np.empty(V, dtype=np.float64)
    for c in range(V):
        scaled[c] = finite(float(z[c]) / s["temperature"], "temperature-scaled logit")
    trace.add(f"{prefix}_scale", "Divide every active computed logit by temperature", "scaled_c=logit_c/temperature",
              "All active operands and computed divisions are saved. Positive temperature is validated before arithmetic; no derived-logit clipping occurs.",
              {"temperature": s["temperature"], **{f"logit{c}": float(z[c]) for c in range(V)}},
              {f"scaled{c}": float(scaled[c]) for c in range(V)})
    base = _choice.direct_distribution(scaled, ids, trace, f"{prefix}_base")
    base_p = np.array(base["probabilities"], dtype=np.float64)
    rank = np.array(sorted(range(V), key=lambda c: (-float(scaled[c]), int(ids[c]))), dtype=np.int32)
    rank_ids = ids[rank].copy()
    inputs, outputs = {}, {}
    for c in range(V):
        inputs.update({f"scaled{c}": float(scaled[c]), f"publicID{c}": int(ids[c])})
    for r, stored in enumerate(rank):
        c = int(stored)
        outputs.update({f"compact{r}": c, f"publicID{r}": int(ids[c]), f"score{r}": float(scaled[c])})
    trace.add(f"{prefix}_rank", "Rank computed scaled scores, breaking ties by public ID", "descending computed scaled logit; exact score tie => ascending public token ID",
              "This order intentionally differs from the base helper greedy metadata, whose ties retain the lowest compact index. No stored or formatted probability is sorted.", inputs, outputs)
    top_k_mask = np.zeros(V, dtype=np.int32)
    top_k_running = np.empty(s["topK"], dtype=np.float64)
    top_k_mass, inputs, outputs = 0.0, dict(topK=s["topK"]), {}
    for r, stored in enumerate(rank):
        c, keep = int(stored), int(r < s["topK"])
        top_k_mask[c] = keep
        probability = float(base_p[c])
        inputs.update({f"compact{r}": c, f"publicID{r}": int(ids[c]), f"baseP{r}": probability})
        outputs[f"keep{r}"] = keep
        if keep:
            inputs[f"before{r}"] = top_k_mass
            top_k_mass = finite(top_k_mass + probability, "top-k mass")
            top_k_running[r] = top_k_mass
            outputs[f"running{r}"] = top_k_mass
    if top_k_mass <= 0:
        raise NumericalFault("UNAVAILABLE", "The top-k retained base probability mass must be positive.")
    outputs["mass"] = top_k_mass
    trace.add(f"{prefix}_topk_mass", "Keep top-k ranks and add their stored base probabilities", "mass starts at 0; in rank order mass=previous+baseP for each kept rank",
              "The complete rank keep decisions are saved. Only retained terms enter the left-to-right sum; no epsilon or replacement class is added.", inputs, outputs)
    top_k_p = np.zeros(V, dtype=np.float64)
    inputs, outputs = dict(mass=top_k_mass), {}
    for c in range(V):
        top_k_p[c] = finite(float(base_p[c]) / top_k_mass, "top-k probability") if top_k_mask[c] else 0.0
        inputs.update({f"baseP{c}": float(base_p[c]), f"keep{c}": int(top_k_mask[c])})
        outputs[f"topKP{c}"] = float(top_k_p[c])
    trace.add(f"{prefix}_topk_normalize", "Renormalize top-k and retain exact removed zeros", "topKP_c=topKMask_c?baseP_c/topKMass:0",
              "Arrays retain every active compact class, including exact algorithmic zero for removed classes.", inputs, outputs)
    final_mask = np.zeros(V, dtype=np.int32)
    nucleus_before, nucleus_running = (np.empty(s["topK"], dtype=np.float64) for _ in range(2))
    nucleus_crossed, nucleus_continue = (np.empty(s["topK"], dtype=np.int32) for _ in range(2))
    cumulative, candidate_count = 0.0, 0
    inputs, outputs = dict(topP=s["topP"], topK=s["topK"]), {}
    for r in range(s["topK"]):
        c, before = int(rank[r]), cumulative
        cumulative = finite(before + float(top_k_p[c]), "nucleus cumulative")
        crossed = int(cumulative >= s["topP"])
        again = int(r + 1 < s["topK"] and (s["topP"] == 1 or not crossed))
        nucleus_before[r], nucleus_running[r] = before, cumulative
        nucleus_crossed[r], nucleus_continue[r] = crossed, again
        final_mask[c] = 1
        inputs.update({f"compact{r}": c, f"publicID{r}": int(ids[c]), f"topKP{r}": float(top_k_p[c]), f"before{r}": before})
        outputs.update({f"running{r}": cumulative, f"keep{r}": 1, f"crossed{r}": crossed, f"continue{r}": again})
        candidate_count += 1
        if not again:
            break
    nucleus = rank[:candidate_count].copy()
    nucleus_ids = ids[nucleus].copy()
    nucleus_before, nucleus_running = nucleus_before[:candidate_count].copy(), nucleus_running[:candidate_count].copy()
    nucleus_crossed, nucleus_continue = nucleus_crossed[:candidate_count].copy(), nucleus_continue[:candidate_count].copy()
    outputs["candidateCount"] = candidate_count
    trace.add(f"{prefix}_nucleus", "Visit ranked top-k entries through the first top-p crossing", "include each visited token; continue while cumulative<topP; topP===1 retains all topK",
              "Every visited operand, running sum and keep/continue decision is real. At topP1 even a rounded prefix cumulative of1 cannot discard the remaining top-k tail.", inputs, outputs)
    final_mass, inputs, outputs = 0.0, {}, {}
    final_running = np.empty(candidate_count, dtype=np.float64)
    for r, stored in enumerate(nucleus):
        c = int(stored)
        inputs.update({f"compact{r}": c, f"topKP{r}": float(top_k_p[c]), f"before{r}": final_mass})
        final_mass = finite(final_mass + float(top_k_p[c]), "nucleus mass")
        final_running[r] = final_mass
        outputs[f"running{r}"] = final_mass
    if final_mass <= 0:
        raise NumericalFault("UNAVAILABLE", "The nucleus retained top-k probability mass must be positive.")
    outputs["mass"] = final_mass
    trace.add(f"{prefix}_final_mass", "Sum the actual kept top-k probabilities again in rank order", "mass starts at 0; mass=previous+topKP for each nucleus entry",
              "This second mass uses the saved top-k probabilities, not the original base probabilities or an ideal-real formula.", inputs, outputs)
    final_p = np.zeros(V, dtype=np.float64)
    inputs, outputs = dict(mass=final_mass), {}
    for c in range(V):
        final_p[c] = finite(float(top_k_p[c]) / final_mass, "final sampling probability") if final_mask[c] else 0.0
        inputs.update({f"topKP{c}": float(top_k_p[c]), f"keep{c}": int(final_mask[c])})
        outputs[f"finalP{c}"] = float(final_p[c])
    trace.add(f"{prefix}_final_normalize", "Normalize the nucleus into the final sampling distribution", "finalP_c=finalMask_c?topKP_c/finalMass:0",
              "Kept entries may have actual zero probability after helper underflow. Removed entries are exact zero; positive support is checked before selection.", inputs, outputs)
    cdf_compact = np.array(sorted((int(c) for c in nucleus), key=lambda c: int(ids[c])), dtype=np.int32)
    cdf_ids = ids[cdf_compact].copy()
    cdf_before, cdf_running = (np.empty(candidate_count, dtype=np.float64) for _ in range(2))
    total, positive_count, last_positive = 0.0, 0, -1
    inputs, outputs = {}, {}
    for i, stored in enumerate(cdf_compact):
        c, probability = int(stored), float(final_p[int(stored)])
        cdf_before[i] = total
        inputs.update({f"compact{i}": c, f"publicID{i}": int(ids[c]), f"probability{i}": probability, f"before{i}": total})
        total = finite(total + probability, "CDF cumulative")
        cdf_running[i] = total
        outputs[f"running{i}"] = total
        if probability > 0:
            positive_count += 1
            last_positive = i
        outputs[f"positive{i}"] = int(probability > 0)
    if last_positive < 0:
        raise NumericalFault("UNAVAILABLE", "Sampling requires positive support.")
    outputs.update(positiveCount=positive_count, lastPositive=last_positive)
    trace.add(f"{prefix}_cdf", "Build a separately ordered CDF by ascending public ID", "CDF starts at 0; cumulative_i=previous+finalP[public-order compact_i]",
              "Every retained entry is present, including kept zero probabilities. The final cumulative is saved as computed, never forced to1.", inputs, outputs)
    rng = rng_step(s["seed"])
    trace.add(f"{prefix}_rng", "Advance the Book III unsigned 32-bit LCG exactly once", "signedProduct=imul(1664525,seed); sum=signedProduct+1013904223; nextSeed=sum>>>0; u=nextSeed/4294967296",
              "One draw is consumed even for a single candidate. Unsigned states and the integer sum use exact integer-valued binary64 evidence, never signed-int32 wrapping storage.",
              dict(seed=rng["seed"], multiplier=1664525, increment=rng["increment"], modulus=4294967296),
              {key: rng[key] for key in ("signedProduct", "sum", "nextSeed", "uniform", "drawCount")})
    selected_index, inputs, outputs = -1, dict(uniform=rng["uniform"]), {}
    for i, stored in enumerate(cdf_compact):
        c = int(stored)
        probability, cumulative = float(final_p[c]), float(cdf_running[i])
        positive, below = int(probability > 0), int(rng["uniform"] < cumulative)
        take = int(selected_index < 0 and positive and below)
        inputs.update({f"compact{i}": c, f"probability{i}": probability, f"cumulative{i}": cumulative})
        outputs.update({f"positive{i}": positive, f"below{i}": below, f"take{i}": take})
        if take:
            selected_index = i
    fallback = int(selected_index < 0)
    if fallback:
        selected_index = last_positive
    sampled_row = int(cdf_compact[selected_index])
    sampled_id, sampled_probability = int(ids[sampled_row]), float(final_p[sampled_row])
    outputs.update(fallback=fallback, selectedCDFIndex=selected_index, sampledRow=sampled_row,
                   sampledID=sampled_id, sampledProbability=sampled_probability, candidateCount=candidate_count)
    trace.add(f"{prefix}_select", "Select the first positive half-open CDF interval", "first positive entry with u<cumulative; if none, use last positive entry and record fallback1",
              "Equality belongs to the following interval. Every exact predicate is saved. The fallback covers a finite summation gap; it does not alter any saved probability or CDF.", inputs, outputs)

    def f(identifier, axis, values, provenance):
        return _choice._tensor(identifier, axis, np.array(values, dtype=np.float64), provenance)

    def integer(identifier, axis, values, provenance):
        return _choice._tensor(identifier, axis, np.array(values, dtype=np.int32), provenance)

    tensors = [
        f("InputLogits", "Class", z, "Validated actual sampler logits; derived logits are not clipped."),
        f("ScaledLogits", "Class", scaled, "Actual InputLogits/temperature in compact order."),
        *({**record, "id": f"Base{record['id']}", "provenance": f"Full scaled-logit base distribution; its Next metadata is greedy, not sampled. {record['provenance']}"} for record in base["tensors"]),
        integer("RankCompact", "Rank", rank, "Descending computed ScaledLogits; exact ties ascend public ID."),
        integer("RankIDs", "Rank", rank_ids, "Public IDs gathered at RankCompact."),
        integer("TopKMask", "Class", top_k_mask, "Complete active compact mask; first topK ranks are1."),
        f("TopKRunning", "TopKRank", top_k_running, "Actual baseP rank-order running sums from zero."),
        f("TopKMass", "Scalar", [top_k_mass], "Last actual TopKRunning value, required positive."),
        f("TopKP", "Class", top_k_p, "Kept BaseP/TopKMass; removed compact classes exact0."),
        integer("NucleusCompact", "NucleusRank", nucleus, "Actual visited top-k rank prefix, including first crossing; topP1 visits all."),
        integer("NucleusIDs", "NucleusRank", nucleus_ids, "Public IDs at actual visited nucleus ranks."),
        f("NucleusBefore", "NucleusRank", nucleus_before, "Actual cumulative operand before each visited TopKP addition."),
        f("NucleusRunning", "NucleusRank", nucleus_running, "Actual cumulative TopKP in visited rank order."),
        integer("NucleusCrossed", "NucleusRank", nucleus_crossed, "Exact saved cumulative>=topP predicate for each visit."),
        integer("NucleusContinue", "NucleusRank", nucleus_continue, "Actual next-visit decision, including topP===1 special policy."),
        integer("FinalMask", "Class", final_mask, "Complete active compact mask of actually visited nucleus entries."),
        f("FinalRunning", "NucleusRank", final_running, "Second actual kept TopKP mass accumulation in rank order, from zero."),
        f("FinalMass", "Scalar", [final_mass], "Last actual FinalRunning value, required positive."),
        f("FinalP", "Class", final_p, "Actual kept TopKP/FinalMass; all removed entries exact0."),
        integer("CDFCompact", "CDFEntry", cdf_compact, "Retained compact indices sorted separately by ascending public ID."),
        integer("CDFIDs", "CDFEntry", cdf_ids, "Ascending public IDs, including retained zero-probability entries."),
        f("CDFBefore", "CDFEntry", cdf_before, "Actual final-P cumulative operand before each public-order addition."),
        f("CDFRunning", "CDFEntry", cdf_running, "Actual public-order cumulative sum; last entry is not forced to1."),
        {**f("RNGState", "StateEndpoint", [rng["seed"], rng["nextSeed"]], "Initial and next unsigned uint32 states stored exactly in float64, without int32 conversion."), "precision": 0},
        {**f("RNGArithmetic", "IntegerOperand", [rng["signedProduct"], rng["increment"], rng["sum"]], "Actual signed imul low32 product, increment and exact integer-valued sum in float64."), "precision": 0},
        f("Uniform", "Draw", [rng["uniform"]], "Exact dyadic nextSeed/2^32, in [0,1); exactly one draw."),
        integer("SampledRow", "Decision", [sampled_row], "Compact class selected from the actual final CDF and draw."),
        integer("SampledID", "Decision", [sampled_id], "Public ID at SampledRow; distinct from BaseNextID greedy metadata."),
        f("SampledProbability", "Decision", [sampled_probability], "Stored FinalP gathered at SampledRow, never the base greedy probability."),
    ]
    result = dict(classIDs=ids.tolist(), logits=z.tolist(), scaled=scaled.tolist(), base=base,
                rankCompact=rank.tolist(), rankIDs=rank_ids.tolist(), topKMask=top_k_mask.tolist(), topKRunning=top_k_running.tolist(), topKMass=top_k_mass, topKP=top_k_p.tolist(),
                nucleusCompact=nucleus.tolist(), nucleusIDs=nucleus_ids.tolist(), nucleusBefore=nucleus_before.tolist(), nucleusRunning=nucleus_running.tolist(),
                nucleusCrossed=nucleus_crossed.tolist(), nucleusContinue=nucleus_continue.tolist(), finalMask=final_mask.tolist(), finalRunning=final_running.tolist(), finalMass=final_mass,
                finalP=final_p.tolist(), cdfCompact=cdf_compact.tolist(), cdfIDs=cdf_ids.tolist(), cdfBefore=cdf_before.tolist(), cdfRunning=cdf_running.tolist(), rng=rng,
                selectedCDFIndex=selected_index, sampledRow=sampled_row, sampledID=sampled_id, sampledProbability=sampled_probability, candidateCount=candidate_count,
                positiveCount=positive_count, fallback=fallback, tensors=tensors)
    return json.loads(json.dumps(result, allow_nan=False))


def compute_sampling(state):
    """Full ordered IV46 chapter record following the adopted actual inventory."""
    s = sampling_state(state)
    raw_z = np.array([s[f"z{c}"] for c in range(5)], dtype=np.float64)
    trace = _choice.ChoiceTrace()
    trace.add("setup", "Validate all ten raw fields before sampling", "V3..5; all five raw z in [-40,40]; temperature .25..4; topK1..V; 0<topP<=1; seed uint32",
              "Inactive logits validate too. The only RNG is the explicitly recorded Book III LCG; base greedy metadata is not the sampled choice.",
              s, dict(classCount=s["V"], rawLogitCount=5))
    sample = sample_next(raw_z[:s["V"]], {key: s[key] for key in OPTION_FIELDS}, trace)
    trace.add("finish", "Keep the sampled decision separate from base greedy evidence", "sampledProbability=FinalP[sampledRow]; nextSeed=one LCG transition",
              "The complete base, top-k, nucleus, CDF and RNG records remain available. A single candidate still consumes exactly one draw.",
              dict(sampledRow=sample["sampledRow"], selectedCDFIndex=sample["selectedCDFIndex"]),
              dict(sampledID=sample["sampledID"], sampledProbability=sample["sampledProbability"], candidateCount=sample["candidateCount"], nextSeed=sample["rng"]["nextSeed"]))
    base, rng = sample["base"], sample["rng"]
    outputs = dict(sampledID=sample["sampledID"], sampledProbability=sample["sampledProbability"], candidateCount=sample["candidateCount"], nextSeed=rng["nextSeed"],
                   classCount=s["V"], sampledRow=sample["sampledRow"], selectedCDFIndex=sample["selectedCDFIndex"], positiveCount=sample["positiveCount"], fallback=sample["fallback"],
                   drawCount=rng["drawCount"], initialSeed=s["seed"], uniform=rng["uniform"], temperature=s["temperature"], topK=s["topK"], topP=s["topP"],
                   baseGreedyRow=base["nextRow"], baseGreedyID=base["nextID"], baseGreedyProbability=base["nextProbability"],
                   max=base["max"], denominator=base["denominator"], logS=base["logS"], logsumexp=base["lse"],
                   topKMass=sample["topKMass"], finalMass=sample["finalMass"], cdfTotal=sample["cdfRunning"][-1], rawLogitCount=5)
    for step in trace.steps:
        outputs.update({f"{step['id']}_{key}": value for key, value in step["outputs"].items()})
    return dict(status="defined", outputs=outputs, steps=trace.steps,
                tensors=[_choice._tensor("RawZ", "ModelRow", raw_z, "All five validated editable raw logits, including inactive slots."), *sample["tensors"]])


def source_self_check():
    """DEFERRED explicit leaf assertions; never run on import or normal query."""
    assert __debug__, "Deferred checks require assertions enabled."
    assert Path(_choice.__file__).resolve() == _path
    assert rng_step(0)["nextSeed"] == 1013904223
    assert rng_step(1013904223)["nextSeed"] == 1196435762
    edge = rng_step(4294967295)
    assert edge["signedProduct"] == -1664525 and edge["nextSeed"] == 1012239698
    options = dict(temperature=1, topK=3, topP=1, seed=0)
    row = sample_next([1, 0, 0], options, _choice.ChoiceTrace())
    assert row["sampledID"] == 97 and row["candidateCount"] == 3 and row["rng"]["drawCount"] == 1
    one = sample_next([1, 0, 0], {**options, "topK": 1}, _choice.ChoiceTrace())
    assert one["sampledProbability"] == 1 and one["rng"]["nextSeed"] == 1013904223
    tied = sample_next([0, 0, 1, 1, 0], {**options, "topK": 1}, _choice.ChoiceTrace())
    assert tied["sampledID"] == 256 and tied["base"]["nextID"] == 512
    uniform = sample_next([0] * 5, options, _choice.ChoiceTrace())
    assert uniform["rankCompact"] == [0, 1, 3, 4, 2] and uniform["topKMask"] == [1, 1, 0, 1, 0]
    thin = sample_next([40, -40, -40], {**options, "temperature": 0.25}, _choice.ChoiceTrace())
    assert thin["candidateCount"] == 3 and all(p > 0 for p in thin["finalP"])
    underflow = sample_next([0, -1000, -1000], options, _choice.ChoiceTrace())
    assert underflow["finalP"] == [1, 0, 0] and underflow["positiveCount"] == 1
    collapsed = sample_next([0, float.fromhex("0x0.0000000000001p-1022"), 0], {**options, "temperature": 4}, _choice.ChoiceTrace())
    assert collapsed["scaled"] == [0, 0, 0] and collapsed["rankCompact"] == [0, 1, 2]
    half_options = {**options, "topK": 2, "seed": 2782269413}
    half = sample_next([0, 0, -1], half_options, _choice.ChoiceTrace())
    assert half["rng"]["nextSeed"] == 2147483648 and half["rng"]["uniform"] == 0.5
    assert half["finalP"] == [0.5, 0.5, 0] and half["cdfRunning"] == [0.5, 1]
    assert half["sampledID"] == 98 and half["fallback"] == 0
    zero = sample_next([-1000, 0, 0], {**options, "seed": 634785765}, _choice.ChoiceTrace())
    assert zero["rng"]["nextSeed"] == 0 and zero["rng"]["uniform"] == 0
    assert zero["finalP"] == [0, 0.5, 0.5] and zero["sampledID"] == 98 and zero["fallback"] == 0
    for raw, opts, prefix, code in (([], {}, "", "INVALID_INPUT"), ([], {}, "s", "UNSUPPORTED_SIZE"),
                                    ([float("nan"), 0, 0], {**options, "temperature": 0}, "s", "INVALID_INPUT"),
                                    ([1, True, 0], options, "s", "NONFINITE"),
                                    ([1e308, -1e308, 0], {**options, "temperature": 0.25}, "s", "NONFINITE")):
        try:
            sample_next(raw, opts, _choice.ChoiceTrace(), prefix)
        except NumericalFault as error:
            assert error.code == code
        else:
            raise AssertionError("Invalid sampler boundary was accepted")
    for V, code in ((float("nan"), "NONFINITE"), (float("inf"), "NONFINITE"), (True, "NONFINITE"),
                    (2, "INVALID_INPUT"), (3.5, "INVALID_INPUT")):
        try:
            sampling_options({}, V)
        except NumericalFault as error:
            assert error.code == code and "V" in str(error)
        else:
            raise AssertionError("Invalid direct options V was accepted")
    class HostileList(list):
        def __getitem__(self, key):
            raise AssertionError("Custom array indexing must not be invoked")
    try:
        sample_next(HostileList([1, 0, 0]), options, _choice.ChoiceTrace())
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT"
    else:
        raise AssertionError("Sampler accepted a hostile container")
    class HostileDict(dict):
        def __getitem__(self, key):
            raise AssertionError("Custom mapping indexing must not be invoked")
    for raw in (HostileDict(options), {}, {**options, "extra": 0}):
        try:
            sampling_options(raw, 3)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Sampler accepted invalid own options")
    trace = _choice.ChoiceTrace()
    saved = sample_next([1, 0, 0], options, trace)
    assert list(saved) == ["classIDs", "logits", "scaled", "base", "rankCompact", "rankIDs", "topKMask", "topKRunning", "topKMass", "topKP",
                           "nucleusCompact", "nucleusIDs", "nucleusBefore", "nucleusRunning", "nucleusCrossed", "nucleusContinue", "finalMask", "finalRunning", "finalMass", "finalP",
                           "cdfCompact", "cdfIDs", "cdfBefore", "cdfRunning", "rng", "selectedCDFIndex", "sampledRow", "sampledID", "sampledProbability", "candidateCount", "positiveCount", "fallback", "tensors"]
    assert list(saved["rng"]) == ["seed", "signedProduct", "increment", "sum", "nextSeed", "uniform", "drawCount"]
    assert len(trace.steps) == 19 and len(saved["tensors"]) == 39
    assert [step["id"] for step in trace.steps] == ["sample_scale", "sample_base_max", "sample_base_exp_0", "sample_base_exp_1", "sample_base_exp_2", "sample_base_normalize",
                                                       "sample_base_probability_0", "sample_base_probability_1", "sample_base_probability_2", "sample_base_argmax", "sample_rank", "sample_topk_mass",
                                                       "sample_topk_normalize", "sample_nucleus", "sample_final_mass", "sample_final_normalize", "sample_cdf", "sample_rng", "sample_select"]
    assert saved["nucleusContinue"] == [1, 1, 0]
    for tensor in half["tensors"]:
        assert list(tensor) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
    rng_tensor = next(tensor for tensor in half["tensors"] if tensor["id"] == "RNGState")
    assert rng_tensor["dtype"] == "float64" and rng_tensor["precision"] == 0 and rng_tensor["values"] == [2782269413, 2147483648]
    assert all(tensor["dtype"] == "int32" for tensor in saved["tensors"] if tensor["id"] in ("RankCompact", "RankIDs", "TopKMask", "FinalMask", "SampledRow", "SampledID"))
    boundary = sample_next([0, 0, -1], {**options, "topP": 0.5, "topK": 2}, _choice.ChoiceTrace())
    assert boundary["candidateCount"] == 1 and boundary["finalP"] == [1, 0, 0] and boundary["nucleusCrossed"] == [1]
    before = saved["base"]["tensors"][0]["values"].copy()
    saved["tensors"][2]["values"][0] = -1
    assert saved["base"]["tensors"][0]["values"] == before
    assert sample_next([1, 0, 0], options, _choice.ChoiceTrace())["classIDs"] == [97, 98, 512]
