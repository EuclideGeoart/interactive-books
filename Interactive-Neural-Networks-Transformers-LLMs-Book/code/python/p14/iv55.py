"""IV55 complete canonical public record — SOURCE ONLY, ALL EXECUTION UNRUN.

Adjacent NumPy storage and scalar mechanisms supply actual retained operands.
This file binds the owner-adopted ordered root, steps, aliases, tensors and texts.
Project closure: exactly iv55.py and adjacent transfer_reference.py.
Import and ordinary queries never run self-checks; explicit --self-check does.
"""
import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "_p14_iv55_transfer_reference", Path(__file__).resolve().with_name("transfer_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent transfer_reference.py")
_reference = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_reference)

DEFAULT_IV55 = _reference.DEFAULT_IV55
NumericalFault = _reference.NumericalFault
raw_state = _reference.raw_state
fixed_data = _reference.fixed_data
evaluate_transfer = _reference.evaluate_transfer
transfer_sgd = _reference.transfer_sgd
memorize_transfer = _reference.memorize_transfer
mechanics_experiment = _reference.mechanics_experiment


def _same_words(actual, expected):
    assert len(actual) == len(expected)
    for left, right in zip(actual, expected):
        assert type(left) is float and type(right) is float
        assert _reference._word(left) == _reference._word(right)


def _expect_fault(code, operation, *args):
    try:
        operation(*args)
    except NumericalFault as fault:
        assert fault.code == code
    else:
        raise AssertionError(f"Expected {code}")


def check_raw_guards():
    """Finite-before-domain precedence, bool rejection and inactive raw controls."""
    default = dict(DEFAULT_IV55)
    assert tuple(raw_state(default)) == ("preUpdates", "updates", "scope", "eta")
    for bad in (None, [], (), {**default, "extra": 0}, {key: default[key] for key in default if key != "eta"}):
        _expect_fault("INVALID_INPUT", raw_state, bad)
    class DictSubclass(dict):
        pass
    _expect_fault("INVALID_INPUT", raw_state, DictSubclass(default))
    for key in default:
        for bad in (True, False, None, "0", float("nan"), float("inf"), -float("inf")):
            _expect_fault("NONFINITE", raw_state, {**default, key: bad})
        _expect_fault("INVALID_INPUT", raw_state, {**default, key: 10 ** 400})
    for key in ("preUpdates", "updates"):
        for bad in (-1, 4, 0.5):
            _expect_fault("INVALID_INPUT", raw_state, {**default, key: bad})
    for key, bad in (("scope", 2), ("eta", -0.5), ("eta", 2.5)):
        _expect_fault("INVALID_INPUT", raw_state, {**default, key: bad})
    # A late nonfinite wins over an earlier finite-domain defect (even huge int).
    for bad in (4, 10 ** 400):
        _expect_fault("NONFINITE", raw_state, {**default, "preUpdates": bad, "eta": float("nan")})
    _expect_fault("INVALID_INPUT", raw_state, dict(preUpdates=0, updates=0, scope=0, eta=3.0))
    negative_zero = raw_state(dict(preUpdates=0, updates=0, scope=1, eta=-0.0))
    _same_words([negative_zero["eta"]], [-0.0])
    for p in range(4):
        for u in range(4):
            for scope in (0, 1):
                for eta in (0.0, -0.0, 0.5, 2.0):
                    state = raw_state(dict(preUpdates=p, updates=u, scope=scope, eta=eta))
                    assert state["preUpdates"] == p and state["updates"] == u and state["scope"] == scope
                    _same_words([state["eta"]], [eta])


def check_hand_anchors():
    """Literal dyadic expectations derived on paper, never fed to the mechanism."""
    result = mechanics_experiment(dict(DEFAULT_IV55))
    assert result["data"] == [
        [-1.0, 0.0, 1.0, 0.0, 1.0, 0.5, 1.0],
        [-0.5, 0.0, 0.5, 0.0, 0.5, 0.25, 0.5],
        [0.5, 0.5, 0.0, 0.5, 0.0, 0.5, -0.25],
        [1.0, 1.0, 0.0, 1.0, 0.0, 1.0, -0.5],
        [-0.75, 0.0, 0.75, 0.0, 0.75, 0.375, 0.75],
        [-0.25, 0.0, 0.25, 0.0, 0.25, 0.125, 0.25],
        [0.25, 0.25, 0.0, 0.25, 0.0, 0.25, -0.125],
        [0.75, 0.75, 0.0, 0.75, 0.0, 0.75, -0.375],
    ]
    pre = result["pre"]["stages"]
    for stage, diagonal in zip(pre, (0.0, 5.0 / 32.0, 295.0 / 1024.0)):
        _same_words(stage["weights"], [diagonal, 0.0, 0.0, diagonal])
    assert pre[0]["trainHalfMSE"] == 5.0 / 16.0
    assert pre[1]["trainHalfMSE"] == 3645.0 / 16384.0
    assert pre[2]["trainHalfMSE"] == 2657205.0 / 16777216.0
    prepared = result["prepared"]["stages"]
    _same_words(prepared[0]["mathematicalGradient"],
                [-3645.0 / 16384.0, -5.0 / 32.0, 5.0 / 32.0, -3645.0 / 16384.0])
    _same_words(prepared[1]["weights"],
                [13085.0 / 32768.0, 5.0 / 64.0, -5.0 / 64.0, 13085.0 / 32768.0])
    _same_words([row["product"] for row in prepared[0]["gradients"][0]["contributions"]],
                [-0.0, -0.0, -729.0 / 4096.0, -729.0 / 1024.0])
    assert prepared[0]["trainHalfMSE"] == 3967925.0 / 16777216.0
    assert prepared[1]["trainHalfMSE"] == 2892617325.0 / 17179869184.0
    assert prepared[1]["validationHalfMSE"] == 2892617325.0 / 34359738368.0
    fresh = result["fresh"]["stages"]
    assert fresh[0]["trainHalfMSE"] == 25.0 / 64.0
    _same_words(fresh[1]["weights"], [5.0 / 32.0, 5.0 / 64.0, -5.0 / 64.0, 5.0 / 32.0])
    assert fresh[1]["trainHalfMSE"] == 18225.0 / 65536.0
    assert fresh[1]["validationHalfMSE"] == 18225.0 / 131072.0
    diagonal = mechanics_experiment({**dict(DEFAULT_IV55), "scope": 1})["prepared"]["stages"][-1]
    _same_words(diagonal["weights"], [13085.0 / 32768.0, 0.0, 0.0, 13085.0 / 32768.0])
    assert diagonal["trainHalfMSE"] == 3279279725.0 / 17179869184.0
    assert diagonal["validationHalfMSE"] == 3279279725.0 / 34359738368.0
    p3 = mechanics_experiment(dict(preUpdates=3, updates=0, scope=0, eta=0.5))
    _same_words(p3["pre"]["stages"][-1]["weights"],
                [13085.0 / 32768.0, 0.0, 0.0, 13085.0 / 32768.0])


def check_helper_guards_and_words():
    """Ambient states, OLD WORD frozen entries, representability and errors."""
    data, mask, zeros = fixed_data()["data"], [1, 1, 1, 1], [0.0, 0.0, 0.0, 0.0]
    _expect_fault("SHAPE_MISMATCH", evaluate_transfer, zeros[:3], data, 0, mask)
    _expect_fault("SHAPE_MISMATCH", evaluate_transfer, zeros, data[:7], 0, mask)
    _expect_fault("INVALID_INPUT", evaluate_transfer, zeros, data, 2, mask)
    _expect_fault("INVALID_INPUT", evaluate_transfer, zeros, data, 10 ** 400, mask)
    _expect_fault("INVALID_INPUT", evaluate_transfer, zeros, data, 0, [1, 2, 1, 1])
    _expect_fault("INVALID_INPUT", evaluate_transfer, zeros, data, 0, [1, 10 ** 400, 1, 1])
    _expect_fault("NONFINITE", evaluate_transfer, zeros, data, 2, [1, True, 1, 1])
    _expect_fault("NONFINITE", evaluate_transfer, [10 ** 400, 0.0, 0.0, 0.0], data, 0, mask)
    _expect_fault("NONFINITE", evaluate_transfer, [float.fromhex("0x1.fffffffffffffp+1023"), 0.0, 0.0, 0.0], data, 0, mask)
    _expect_fault("INVALID_INPUT", transfer_sgd, zeros, zeros, [-0.0, 0.0, 0.0, 0.0], [0, 0, 0, 0], 0.5)
    _expect_fault("INVALID_INPUT", transfer_sgd, zeros, [1.0] * 4, zeros, mask, 0.5)
    _expect_fault("NONFINITE", transfer_sgd, zeros, zeros, zeros, [2, 1, 1, 1], float("nan"))
    _expect_fault("INVALID_INPUT", transfer_sgd, zeros, zeros, zeros, mask, 10 ** 400)
    _expect_fault("INVALID_INPUT", transfer_sgd, zeros, zeros, zeros, [1, 10 ** 400, 1, 1], 0.5)
    signed = transfer_sgd(zeros, [-0.0, 0.0, 0.0, 0.0], [-0.0, 0.0, 0.0, 0.0], mask, -0.0)
    _same_words([signed["coordinates"][0]["mathematical"], signed["coordinates"][0]["effective"]], [-0.0, -0.0])
    _same_words([signed["coordinates"][0]["eta"], signed["coordinates"][0]["delta"]], [-0.0, 0.0])
    _expect_fault("INVALID_INPUT", transfer_sgd, zeros, [-0.0, 0.0, 0.0, 0.0], zeros, mask, 0.5)
    for eta in (0.0, -0.0, 0.5, 2.0):
        old, mathematical, frozen_mask = [1.25, -0.0, -2.5, 0.0], [2.0, -1.0, 3.0, 0.0], [0, 0, 0, 0]
        transition = transfer_sgd(old, mathematical, zeros, frozen_mask, eta)
        _same_words(transition["weights"], old)
        for i, row in enumerate(transition["coordinates"]):
            _same_words([row["old"], row["committed"], row["effective"]], [old[i], old[i], 0.0])
            _same_words([row["delta"]], [eta * 0.0])
    mixed = transfer_sgd([1.0, 2.0, -0.0, 4.0], [1.0, -2.0, 3.0, 4.0],
                         [1.0, 0.0, 0.0, 4.0], [1, 0, 0, 1], 0.5)
    _same_words(mixed["weights"], [0.5, 2.0, -0.0, 2.0])
    ambient = evaluate_transfer([1.0, 2.0, 3.0, 4.0], data, 1, [0, 0, 0, 0])
    _same_words(ambient["effectiveGradient"], zeros)
    assert any(value != 0.0 for value in ambient["mathematicalGradient"])
    # No origin/coherence assertion: shape-correct ambient rows remain accepted.
    ambient_data = [row[:] for row in data]
    ambient_data[0] = [3.0, 2.0, 3.0, 0.5, -0.5, 1.25, -1.25]
    assert evaluate_transfer([1.0, 2.0, 3.0, 4.0], ambient_data, 1, mask)["predictions"][:2] == [8.0, 18.0]
    captured = evaluate_transfer(zeros, data, 0, mask)
    data[0][1], zeros[0], mask[0] = 123.0, 123.0, 0
    assert captured["weights"][0] == 0.0 and captured["mask"][0] == 1
    assert captured["forwards"][0]["products"][0]["feature"] == 0.0


def check_memorizer():
    result = mechanics_experiment(dict(DEFAULT_IV55))
    memo, pre = result["memorizer"], result["pre"]["stages"][-1]
    assert memo["matches"] == [0, 1, 2, 3, -1, -1, -1, -1]
    assert sum(len(row["comparisons"]) for row in memo["selections"]) == 32
    assert len(memo["keys"]) + sum(len(pair) for pair in memo["targets"]) == 12
    assert memo["trainHalfMSE"] == 0.0
    assert memo["validationHalfMSE"] == 3967925.0 / 33554432.0
    _same_words(memo["preparedPredictions"], pre["predictions"])
    _same_words(memo["predictions"][8:], pre["predictions"][8:])
    for i in range(4):
        _same_words(memo["predictions"][2 * i:2 * i + 2], result["data"][i][5:7])
    data, saved = fixed_data()["data"], [-0.0, 0.0] * 8
    _expect_fault("SHAPE_MISMATCH", memorize_transfer, data, saved[:15])
    _expect_fault("NONFINITE", memorize_transfer, data, [True] + saved[1:])
    _expect_fault("NONFINITE", memorize_transfer, data, [10 ** 400] + saved[1:])
    data[1] = data[0][:]  # coherent duplicate key/feature/target, first index wins
    duplicated = memorize_transfer(data, saved)
    assert duplicated["matches"][:2] == [0, 0]
    assert len(duplicated["selections"][0]["comparisons"]) == 4
    assert duplicated["selections"][0]["comparisons"][1]["equal"] == 1
    _same_words(duplicated["predictions"][8:], saved[8:])
    saved[8], data[0][5] = 17.0, 17.0
    _same_words(duplicated["predictions"][8:10], [-0.0, 0.0])
    assert duplicated["targets"][0][0] == 0.5


def check_controls_and_structure():
    """Every bounded loop count, final diagnostics, eta0 and saved-state isolation."""
    for p in range(4):
        for u in range(4):
            for scope in (0, 1):
                for eta in (0.0, -0.0, 0.5, 2.0):
                    result = mechanics_experiment(dict(preUpdates=p, updates=u, scope=scope, eta=eta))
                    assert len(result["construction"]) == 8
                    for name, updates in (("pre", p), ("prepared", u), ("fresh", u)):
                        cohort = result[name]
                        assert len(cohort["stages"]) == updates + 1 and len(cohort["transitions"]) == updates
                        for stage, evaluated in enumerate(cohort["stages"]):
                            assert evaluated["diagnosticOnly"] == int(stage == updates)
                            assert len(evaluated["forwards"]) == 8 and len(evaluated["predictions"]) == 16
                            assert len(evaluated["gradients"]) == 4
                            for gradient in evaluated["gradients"]:
                                assert len(gradient["contributions"]) == 4
                            for row in evaluated["forwards"]:
                                assert len(row["products"]) == 4
                            for split in ("train", "validation"):
                                assert len(evaluated["losses"][split]["additions"]) == 4
                                assert evaluated["losses"][split]["divisor"] == 4.0
                        for stage, transition in enumerate(cohort["transitions"]):
                            _same_words(transition["weights"], cohort["stages"][stage + 1]["weights"])
                            for i, coordinate in enumerate(transition["coordinates"]):
                                _same_words([coordinate["old"]], [cohort["stages"][stage]["weights"][i]])
                                if not coordinate["enabled"]:
                                    _same_words([coordinate["committed"]], [coordinate["old"]])
                        if name != "pre" and eta == 0.0:
                            # Numeric invariance; enabled zero signs still follow arithmetic.
                            assert cohort["stages"][-1]["weights"] == cohort["stages"][0]["weights"]
                    _same_words(result["prepared"]["initialWeights"], result["pre"]["stages"][-1]["weights"])
                    _same_words(result["fresh"]["initialWeights"], [0.0] * 4)
                    if p == 0:
                        assert result["prepared"]["stages"][0]["weights"] == result["fresh"]["stages"][0]["weights"]
                    assert result["memorizer"]["trainHalfMSE"] == 0.0
    # Independent fresh calls and later mutable records cannot alter earlier states.
    result = mechanics_experiment(dict(preUpdates=3, updates=3, scope=0, eta=0.5))
    original = result["pre"]["stages"][-1]["weights"][:]
    result["prepared"]["initialWeights"][0] = 123.0
    result["prepared"]["stages"][-1]["weights"][0] = 456.0
    _same_words(result["pre"]["stages"][-1]["weights"], original)
    _same_words(result["prepared"]["stages"][0]["weights"], original)
    assert mechanics_experiment(dict(DEFAULT_IV55))["pre"]["stages"][-1]["weights"][0] == 295.0 / 1024.0


def source_self_check():
    """Eight explicit terminal checks; ordinary queries reach none of them."""
    if not __debug__:
        raise RuntimeError("Explicit source checks require assertions enabled.")
    check_raw_guards()
    check_hand_anchors()
    check_helper_guards_and_words()
    check_memorizer()
    check_controls_and_structure()
    check_public_record()
    check_query_check_isolation()
    check_cli_boundary()


# Literal public prose copied from the owner-adopted current sources, not parsed.
_STEP_PROSE = {
    "setup": (
        "Set up a small transfer experiment with two output numbers",
        "W:[2,2]; phi:[2,1]; prediction=W phi:[2,1]; PRE eta=0.5; ADAPT eta=eta; scope0:4 enabled, scope1:2 enabled",
        "Pretraining first learns one numeric target rule. Fine-tuning then changes the desired outputs and updates either all readout entries or just the diagonal. A fresh run supplies a comparison with the same adaptation data and optimizer. These are fixed features with a learned readout, not language-model token probabilities."),
    "data": (
        "Prepare the two fixed features and both target pairs",
        "negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); preTarget0=phiPlus; preTarget1=phiMinus; scaledMinus=0.5*phiMinus; adaptTarget0=phiPlus+scaledMinus; scaledPlus=-0.5*phiPlus; adaptTarget1=scaledPlus+phiMinus",
        "A feature is a number supplied to the readout. These ReLU features keep the positive and negative parts of the input separate. Pretraining asks for the features themselves; adaptation changes the desired two outputs. The first four authored inputs train the readout and the last four only evaluate it. Features and targets are prepared once."),
    "initial": (
        "Start this cohort from positive-zero weights",
        "weights=[sourceWeight0,sourceWeight1,sourceWeight2,sourceWeight3]; enabled=mask",
        "All four source weights are positive zero. PRE will learn the feature-copy task; the fresh comparison learns ADAPT directly. Neither start uses hand-set pretrained weights."),
    "prepared": (
        "Copy the actual prepared readout into adaptation",
        "weights=[sourceWeight0,sourceWeight1,sourceWeight2,sourceWeight3]; enabled=mask",
        "These source weights are the genuinely evaluated final PRE weights. Copy every value exactly before any adaptation. The two target columns now change to ADAPT while inputs, fixed features and the squared-error loss form stay the same."),
    "forward": (
        "Read out two numbers from the same fixed feature column",
        "product00=w00*phiPlus; product01=w01*phiMinus; product10=w10*phiPlus; product11=w11*phiMinus; prediction0=product00+product01; prediction1=product10+product11",
        "W has two output rows and two feature columns. Multiplying W:[2,2] by phi:[2,1] gives a two-number column. All four products and both sums are performed, including zero products. Every sample in this evaluation uses these same four weights, with no bias or softmax."),
    "loss": (
        "Measure the two output errors for one sample",
        "error0=prediction0-target0; error1=prediction1-target1; square0=error0*error0; square1=error1*error1; half0=square0/2; half1=square1/2; sampleLoss=half0+half1",
        "Each output is a scalar regression value, so its signed error is a difference of numbers. Squaring makes either error direction costly. Add the two half-losses to obtain one sample loss; the later average counts four samples, not eight output coordinates."),
    "mean": (
        "Average four saved sample losses in their original order",
        "sum starts at +0; sum0=initialSum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4",
        "Dataset zero is training; dataset one is held-out validation. Both means are computed independently from their saved sample losses. Validation never contributes a gradient. This ordered average does not divide each output error by eight."),
    "gradient": (
        "Differentiate one readout coordinate using training errors",
        "contribution_j=error_j*feature_j; sum starts at +0 and adds contributions in training-row order; mathematical=sum3/4",
        "A gradient says how the training mean changes when one weight changes slightly. For this linear readout, a weight changes its output in proportion to its feature, giving error times feature. Average the four training contributions. Compute every coordinate even when adaptation will freeze it; final-stage gradients are observations, not extra updates."),
    "mask": (
        "Choose which derivatives the optimizer may use",
        "effective_i=enabled_i==1?mathematical_i:+0",
        "The mathematical derivative describes the loss even for a frozen weight. The effective derivative is the optimizer input: retain that derivative for an enabled weight and select positive zero otherwise. This is a conditional choice, not multiplication by a mask."),
    "stats": (
        "Save this evaluated state and whether an update follows",
        "diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses belong to this same saved W",
        "Stage zero is evaluated before any step. Each later point follows a real simultaneous update and a fresh eight-sample evaluation. At the final requested stage, retain all four gradients for inspection but perform no additional optimizer step. Only actual evaluated points appear in the trajectory."),
    "coordinate": (
        "Propose one weight change from the same old state",
        "delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:old",
        "Subtracting a positive gradient lowers a weight; subtracting a negative one raises it. Every coordinate gets a real multiplication and subtraction, including frozen coordinates. A frozen weight keeps its exact old value and zero sign. All proposals use the unchanged old weights and saved gradients."),
    "commit": (
        "Publish all four proposed coordinates together",
        "nextWeights=[committed0,committed1,committed2,committed3]",
        "This simultaneous publication completes one optimizer step. No coordinate update changes a gradient used for another coordinate. A later stage evaluates the resulting weights again; its final diagnostic gradient causes no additional step."),
    "dictionary": (
        "Copy four training keys and their two desired outputs",
        "dictionary_j=[trainX_j,adaptTarget0_j,adaptTarget1_j], j=0..3",
        "This explicit lookup stores four keys and eight target values, twelve extra numeric slots. It is a constructed counterexample, not a neural network trained by gradient descent. Its fallback will reuse the already saved prepared predictions."),
    "scan": (
        "Compare this input with every stored training key",
        "match starts at -1; for key0..3: equal=(x==keyX); match=(oldMatch==-1 and equal==1)?keyIndex:oldMatch",
        "Perform all four equality comparisons even after finding a match. Keep the first matching index; minus one means none. The fixed eight inputs have four training matches and four held-out misses. If a caller supplies duplicate coherent keys, the first match still wins."),
    "select": (
        "Copy a matched target pair or this sample's saved prepared pair",
        "sourceKind=match==-1?1:0; sourceSample=match==-1?sample:match; sourceIndex0=match==-1?2*sample:3*match+1; sourceIndex1=sourceIndex0+1; source0=match==-1?prepared0:matchedDictionary0; source1=match==-1?prepared1:matchedDictionary1; prediction0=source0; prediction1=source1",
        "Source zero is the dictionary target pair at the first matching training index: in the stored [4,3] dictionary, flat positions 3*match+1 and 3*match+2 skip its x key. Source one is the saved prepared-network prediction at this same sample, at flat positions 2*sample and 2*sample+1 before adaptation. Copy both output values without another neural forward. A perfect lookup fit on training keys says nothing about the missing inputs."),
    "finish": (
        "Compare the final adaptation results and the lookup counterexample",
        "report actual final losses and completed work; final diagnostics add no optimizer steps; dictionary comparisons add no neural forwards",
        "Prepared and fresh losses measure the same ADAPT rule after the same number of adaptation steps. The dictionary can obtain zero training error by copying labels while keeping unadapted predictions on held-out misses. Counts describe this small algorithm, not elapsed time, memory bytes or a general benefit of pretraining."),
}

# Each metadata tuple names the actual row-major table, never an idealized value.
_TENSOR_META = {
    "Data": ([8, 7], ["Sample", "DataField"], "Actual once-prepared authored inputs, features and both target pairs in texts.dataFields order; first four training, last four validation."),
    "AdaptMask": ([2, 2], ["Output", "Feature"], "Actual scope-dependent ADAPT selectors in row-major W order; PRE always enables all four coordinates."),
    "InitialWeights": ([2, 2], ["Output", "Feature"], "Actual cohort initialization: PRE/fresh copy authored positive zeros; prepared ADAPT copies the saved final-PRE weight words."),
    "Weights": ([2, 2], ["Output", "Feature"], "Detached actual same-state W, row-major 00,01,10,11; arbitrary finite represented weights are permitted."),
    "Predictions": ([8, 2], ["Sample", "Output"], "Actual two-output predictions from all four products and both sums per sample, with the same W for all eight rows."),
    "Forward": ([8, 6], ["Sample", "ForwardField"], "Actual product00,product01,product10,product11,prediction0,prediction1; no zero-product shortcut."),
    "Loss": ([8, 9], ["Sample", "LossField"], "Actual target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss in sample order; each sample loss sums both output half-losses."),
    "Reductions": ([2, 4, 3], ["Dataset", "DatasetSample", "ReductionField"], "Actual saved loss, oldSum, sum for each ordered four-sample reduction, training then validation, each initialized at floating positive zero."),
    "Means": ([2], ["Dataset"], "Actual independent training and validation means; each divides its own ordered four-sample sum by floating four."),
    "GradientRows": ([4, 4, 5], ["Coordinate", "TrainSample", "GradientRowField"], "Actual error,feature,contribution,oldSum,sum in coordinate-major then training-row order; each contraction starts at floating positive zero."),
    "MathematicalGradient": ([2, 2], ["Output", "Feature"], "All four actual derivatives of the current training objective; the final cohort stage is diagnostic only."),
    "EffectiveGradient": ([2, 2], ["Output", "Feature"], "Actual conditional mathematical-gradient or floating-positive-zero selection, in row-major W order."),
    "Mask": ([2, 2], ["Output", "Feature"], "Actual numeric zero-or-one selectors in row-major W order; integer values select effective gradients, never rescale features."),
    "Stats": ([4], ["StageField"], "Actual training mean,validation mean,diagnosticOnly,hasNextUpdate in texts.stageFields order; last two positions are integer VALUE selectors."),
    "Update": ([4, 7], ["Coordinate", "UpdateField"], "Actual old,mathematical,effective,enabled,delta,proposed,committed; enabled is an integer VALUE in this mixed float table. Frozen commits copy the old word, including nonzero values and negative zero."),
    "Dictionary": ([4, 3], ["TrainKey", "DictionaryField"], "Actual copied training x,adaptTarget0,adaptTarget1; four keys plus eight target values, twelve extra numeric slots."),
    "Comparisons": ([8, 4, 5], ["Sample", "TrainKey", "ComparisonField"], "Actual x,keyX,equal,oldMatch,match for all 32 comparisons; equal and both match columns are integer VALUE positions in this mixed float table."),
    "Selections": ([8, 9], ["Sample", "SelectionField"], "Actual match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1; first five columns are integer VALUE positions. Source zero indexes target columns at 3*match+1 and 3*match+2 in the flat stored Dictionary:[4,3]; source one indexes 2*sample and 2*sample+1 in the flat saved prepared Predictions:[8,2]."),
    "MemorizerPredictions": ([8, 2], ["Sample", "Output"], "Actual selected two-output values; no new neural forward, gradient or optimizer step."),
    "Matches": ([8], ["Sample"], "Actual first matching training-key index or minus one for every sample; fixed data gives four matches and four misses."),
    "StageMetrics": (None, ["Stage", "Dataset"], "Only actual cohort stages zero through its requested update count; training then independently computed validation mean."),
    "StageWeights": (None, ["Stage", "Coordinate"], "Only actual evaluated cohort weights in row-major 00,01,10,11 order; final weights have a real final evaluation."),
}


def _texts(raw):
    return {
        "trainingScope": "A tiny neural regression readout maps two fixed ReLU features to two scalar outputs. W has four learned entries and no bias. Unlike IV52 text cross-entropy, the loss here measures squared numeric errors; neither hidden features nor a Transformer are trained.",
        "shapePolicy": "For one sample phi=[max(0,x),max(0,-x)]^T:[2,1], W:[2,2], prediction=W phi:[2,1]. Flat W order is 00,01,10,11. With feature rows F:[4,2], batch outputs are F W^T:[4,2]; the transpose explicitly converts column-vector mathematics to row samples.",
        "dataPolicy": "Eight authored nonzero inputs: training [-1,-0.5,0.5,1], held-out [-0.75,-0.25,0.25,0.75]. Features are computed once. PRE targets copy the features; ADAPT targets are T phi with T=[[1,0.5],[-0.5,1]], computed by two half-scalings and two additions. No random sample or unseen test set is implied.",
        "preparationPolicy": "PRE starts at four positive-zero weights and really performs preUpdates full-coordinate steps at fixed learning rate 0.5. Save every evaluated stage from zero through preUpdates. Prepared adaptation copies the final PRE weights exactly; fresh adaptation starts at four positive zeros.",
        "adaptationPolicy": "Both adaptation cohorts use the ADAPT training targets, the same requested updates, learning rate eta and scope. Scope zero enables all four entries; scope one enables only W00 and W11. Inputs, features and loss form stay the same while the target rule changes. Compare actual evaluated states, not fitted curves or ideal optima.",
        "zeroPolicy": "With preUpdates zero, no pretraining has occurred and prepared and fresh starts coincide. With updates zero, both adaptation starts are still evaluated but neither is updated. Eta zero, including negative zero, keeps every requested step and evaluation; multiplication and subtraction still take place.",
        "objectivePolicy": "For each sample compute both predictions, error_o=prediction_o-target_o, square_o=error_o*error_o, half_o=square_o/2, then sampleLoss=half_0+half_1. Each dataset mean adds its four saved sample losses from positive zero in row order and divides by four. This averages samples after summing the two output half-losses; it does not divide by eight.",
        "gradientPolicy": "For each W[o,i], sum the four training products error[o]*phi[i] from positive zero in row order, then divide by four. All four mathematical derivatives belong to the same saved W and objective. Validation never supplies gradients. Each cohort has a final diagnostic gradient with no additional update.",
        "updatePolicy": "Select effective_i=enabled_i?mathematical_i:+0. Compute delta=eta*effective and proposed=old-delta for all four coordinates; commit proposed for enabled entries and the exact old word for frozen entries. Publish all four together. Frozen means preserve the old value, including a nonzero value or negative zero; it never means reset to zero.",
        "memorizerPolicy": "The dictionary copies four training x keys and their eight ADAPT target scalars: twelve extra numeric slots, in addition to the four retained prepared weights. For every input compare all four keys, keeping the first match. Copy a matching target pair or, on a miss, that same sample's saved final-PRE predictions. Compute its losses independently. This constructed lookup is not another neural forward or an SGD-trained network.",
        "evaluationPolicy": "The four held-out inputs have different magnitudes on the same two feature rays. For either homogeneous matrix target and any fixed W, real-arithmetic validation mean equals half the training mean because their feature Gram matrices are 5I/32 and 5I/16. Both means are still computed independently; arbitrary represented arithmetic can round. This grid does not test new directions, nonlinear rules or a population.",
        "transferLimits": "A prepared start can help this adaptation experiment, but this is not a universal transfer benefit. The dictionary fits the four training pairs exactly while retaining unadapted prepared predictions at all four held-out inputs. Perfect training fit alone therefore does not guarantee even this limited held-out performance. These numbers cannot establish LLM cognition, safety or alignment.",
        "computePolicy": "Counts describe actual feature preparation, network evaluations, ordered loss and gradient arithmetic, stored-coordinate proposals and enabled commits. Each gradient batch uses four training rows, counted by gradientRowContributions, and performs sixteen coordinate-by-row multiplications, counted by gradientProducts. Final diagnostics count as gradient work but not optimizer steps. Dictionary comparisons and copies are separate. Counts are not measured seconds, bytes, throughput or hardware savings.",
        "numericPolicy": "Separate finite binary64 additions, subtractions, multiplications and divisions use round-to-nearest ties-to-even, with no fused multiply-add or reordered contraction. Fixed max and comparisons have explicit operands. Raw eta, copied values, products, sums, deltas and proposals retain zero signs; displayed rounding never feeds computation.",
        "diagnosticPolicy": "For eta=positive 0.5, centered differences with h=2^-12 have an exact arithmetic identity only at PRE stages0..preUpdates and prepared/fresh ADAPT stages0..min(1,updates), on enabled coordinates. The first fresh ADAPT state after a step needs the 2^-6 weight grid; the largest selected grid exponent is20. The objective is quadratic in W because features stay fixed. Later ADAPT states and arbitrary eta need complete rounding analysis; zero signs require their own word comparison.",
        "provenance": "Inputs and both target rules are authored examples. Each calculation starts from declared positive-zero weights, actually prepares the PRE state through its requested updates, and copies that state for adaptation. The dictionary is explicitly constructed from training labels; no historical pretrained checkpoint or measured training run is supplied.",
        "rawFields": ["preUpdates", "updates", "scope", "eta"],
        "parameterKeys": ["W00", "W01", "W10", "W11"],
        "cohortKeys": ["pre", "adapt", "fresh"],
        "cohortLabels": ["Pretraining from zero", "Prepared start: no pretraining steps" if raw["preUpdates"] == 0 else "Adaptation from actual pretraining", "Adaptation from fresh zero weights"],
        "taskKeys": ["PRE", "ADAPT"],
        "dataFields": ["x", "phiPlus", "phiMinus", "preTarget0", "preTarget1", "adaptTarget0", "adaptTarget1"],
        "sampleKeys": ["train0", "train1", "train2", "train3", "validation0", "validation1", "validation2", "validation3"],
        "forwardFields": ["product00", "product01", "product10", "product11", "prediction0", "prediction1"],
        "lossFields": ["target0", "target1", "error0", "error1", "square0", "square1", "half0", "half1", "sampleLoss"],
        "datasetKeys": ["training", "validation"],
        "reductionFields": ["loss", "oldSum", "sum"],
        "gradientRowFields": ["error", "feature", "contribution", "oldSum", "sum"],
        "updateFields": ["old", "mathematical", "effective", "enabled", "delta", "proposed", "committed"],
        "stageFields": ["trainHalfMSE", "validationHalfMSE", "diagnosticOnly", "hasNextUpdate"],
        "dictionaryFields": ["x", "adaptTarget0", "adaptTarget1"],
        "comparisonFields": ["x", "keyX", "equal", "oldMatch", "match"],
        "selectionFields": ["match", "sourceKind", "sourceSample", "sourceIndex0", "sourceIndex1", "source0", "source1", "prediction0", "prediction1"],
        "predictionSources": ["dictionary target pair", "same-sample saved prepared prediction pair"],
        "integerValuePolicy": "Mixed float64 tables retain integer values at Update.enabled, Stats.diagnosticOnly/hasNextUpdate, Comparisons.equal/oldMatch/match, and Selections.match/sourceKind/sourceSample/sourceIndex0/sourceIndex1. Masks and matches have int32 dtype and precision zero. These integer selectors and indices are not rounded floating measurements.",
    }


def _step(steps, identifier, family, inputs, outputs):
    label, equation, explanation = _STEP_PROSE[family]
    steps.append(dict(id=identifier, label=label, equation=equation,
                      explanation=explanation, inputs=inputs, outputs=outputs))


def _tensor(identifier, family, values, shape=None):
    fixed_shape, axes, provenance = _TENSOR_META[family]
    integer = family in ("Mask", "AdaptMask", "Matches")
    return dict(id=identifier, shape=list(fixed_shape if shape is None else shape),
                axes=axes[:], dtype="int32" if integer else "float64", values=values[:],
                provenance=provenance, precision=0 if integer else 8)


def _loss_records(evidence, predictions, task, prefix, steps):
    rows, reductions = [], []
    for sample, row in enumerate(evidence["rows"]):
        c0, c1 = row["components"]
        inputs = dict(sample=sample, task=task, prediction0=predictions[2 * sample],
                      prediction1=predictions[2 * sample + 1], target0=c0["target"],
                      target1=c1["target"], divisor=2.0)
        outputs = dict(error0=c0["error"], error1=c1["error"], square0=c0["square"],
                       square1=c1["square"], half0=c0["half"], half1=c1["half"], sampleLoss=row["sampleLoss"])
        _step(steps, f"{prefix}_loss_{sample}", "loss", inputs, outputs)
        rows.extend([c0["target"], c1["target"], *outputs.values()])
    means = []
    for dataset, key in enumerate(("train", "validation")):
        reduced = evidence[key]
        inputs = dict(dataset=dataset, initialSum=reduced["initialSum"], divisor=reduced["divisor"])
        outputs = {}
        for i, addition in enumerate(reduced["additions"]):
            inputs[f"loss{i}"] = addition["value"]
            outputs[f"sum{i}"] = addition["total"]
            reductions.extend([addition["value"], addition["old"], addition["total"]])
        outputs["mean"] = reduced["mean"]
        means.append(reduced["mean"])
        _step(steps, f"{prefix}_mean_{dataset}", "mean", inputs, outputs)
    return [_tensor(f"{prefix}_Loss", "Loss", rows),
            _tensor(f"{prefix}_Reductions", "Reductions", reductions),
            _tensor(f"{prefix}_Means", "Means", means)]


def _evaluation_records(evaluated, data, prefix, steps):
    weights, predictions = evaluated["weights"], evaluated["predictions"]
    forward_rows, gradient_rows = [], []
    for sample, row in enumerate(evaluated["forwards"]):
        inputs = dict(sample=sample, x=data[sample][0], phiPlus=data[sample][1], phiMinus=data[sample][2],
                      w00=weights[0], w01=weights[1], w10=weights[2], w11=weights[3])
        products = [entry["product"] for entry in row["products"]]
        outputs = dict(zip(("product00", "product01", "product10", "product11"), products))
        outputs.update(prediction0=row["predictions"][0], prediction1=row["predictions"][1])
        forward_rows.extend(outputs.values())
        _step(steps, f"{prefix}_forward_{sample}", "forward", inputs, outputs)
    measured = _loss_records(evaluated["losses"], predictions, evaluated["task"], prefix, steps)
    for coordinate, gradient in enumerate(evaluated["gradients"]):
        inputs = dict(coordinate=coordinate, output=coordinate // 2, feature=coordinate % 2,
                      initialSum=gradient["initialSum"], divisor=gradient["divisor"])
        outputs = {}
        for sample, contribution in enumerate(gradient["contributions"]):
            inputs[f"error{sample}"] = contribution["error"]
            inputs[f"feature{sample}"] = contribution["feature"]
            outputs[f"contribution{sample}"] = contribution["product"]
            outputs[f"sum{sample}"] = contribution["total"]
            gradient_rows.extend(contribution[key] for key in ("error", "feature", "product", "old", "total"))
        outputs["mathematical"] = gradient["mathematical"]
        _step(steps, f"{prefix}_gradient_{coordinate}", "gradient", inputs, outputs)
    inputs, outputs = dict(positiveZero=0.0), {}
    for coordinate in range(4):
        inputs[f"mathematical{coordinate}"] = evaluated["mathematicalGradient"][coordinate]
        inputs[f"enabled{coordinate}"] = evaluated["mask"][coordinate]
        outputs[f"effective{coordinate}"] = evaluated["effectiveGradient"][coordinate]
    _step(steps, f"{prefix}_mask", "mask", inputs, outputs)
    return [_tensor(f"{prefix}_Weights", "Weights", weights),
            _tensor(f"{prefix}_Predictions", "Predictions", predictions),
            _tensor(f"{prefix}_Forward", "Forward", forward_rows), *measured,
            _tensor(f"{prefix}_GradientRows", "GradientRows", gradient_rows),
            _tensor(f"{prefix}_MathematicalGradient", "MathematicalGradient", evaluated["mathematicalGradient"]),
            _tensor(f"{prefix}_EffectiveGradient", "EffectiveGradient", evaluated["effectiveGradient"]),
            _tensor(f"{prefix}_Mask", "Mask", evaluated["mask"])]


def _update_records(transition, prefix, steps):
    rows = []
    for coordinate, row in enumerate(transition["coordinates"]):
        inputs = dict(coordinate=coordinate, old=row["old"], mathematical=row["mathematical"],
                      effective=row["effective"], enabled=row["enabled"], eta=row["eta"])
        outputs = {key: row[key] for key in ("delta", "proposed", "committed")}
        _step(steps, f"{prefix}_coordinate_{coordinate}", "coordinate", inputs, outputs)
        rows.extend(row[key] for key in ("old", "mathematical", "effective", "enabled", "delta", "proposed", "committed"))
    _step(steps, f"{prefix}_commit", "commit",
          {f"old{i}": row["old"] for i, row in enumerate(transition["coordinates"])},
          {f"weight{i}": value for i, value in enumerate(transition["weights"])})
    return _tensor(f"{prefix}_Update", "Update", rows)


def _cohort_records(cohort, number, key, data, steps, tensors):
    initial, mask, task = cohort["initialWeights"], cohort["mask"], cohort["task"]
    requested = len(cohort["transitions"])
    inputs = dict(cohort=number, task=task, requestedUpdates=requested, eta=cohort["eta"])
    inputs.update({f"sourceWeight{i}": value for i, value in enumerate(initial)})
    inputs.update({f"mask{i}": value for i, value in enumerate(mask)})
    outputs = {f"weight{i}": value for i, value in enumerate(initial)}
    outputs.update({f"enabled{i}": value for i, value in enumerate(mask)})
    _step(steps, f"{key}_initial", "prepared" if number == 1 else "initial", inputs, outputs)
    tensors.append(_tensor(f"{key}_InitialWeights", "InitialWeights", initial))
    metrics, weights = [], []
    for stage, evaluated in enumerate(cohort["stages"]):
        prefix = f"{key}_stage_{stage}"
        tensors.extend(_evaluation_records(evaluated, data, prefix, steps))
        stats = [evaluated["trainHalfMSE"], evaluated["validationHalfMSE"],
                 int(stage == requested), int(stage < requested)]
        tensors.append(_tensor(f"{prefix}_Stats", "Stats", stats))
        inputs = dict(cohort=number, task=task, stage=stage, requestedUpdates=requested)
        inputs.update({f"weight{i}": value for i, value in enumerate(evaluated["weights"])})
        inputs.update(trainHalfMSE=stats[0], validationHalfMSE=stats[1])
        _step(steps, f"{prefix}_stats", "stats", inputs,
              dict(zip(("trainHalfMSE", "validationHalfMSE", "diagnosticOnly", "hasNextUpdate"), stats)))
        metrics.extend(stats[:2])
        weights.extend(evaluated["weights"])
        if stage < requested:
            tensors.append(_update_records(cohort["transitions"][stage], f"{key}_update_{stage + 1}", steps))
    tensors.extend([_tensor(f"{key}_StageMetrics", "StageMetrics", metrics, [len(cohort["stages"]), 2]),
                    _tensor(f"{key}_StageWeights", "StageWeights", weights, [len(cohort["stages"]), 4])])


def _memorizer_records(memo, steps):
    inputs, outputs, dictionary = {}, {}, []
    for key, row in enumerate(memo["dictionary"]):
        x, pair = row[0], row[1:3]
        inputs.update({f"dataX{key}": x, f"dataTarget{key}_0": pair[0], f"dataTarget{key}_1": pair[1]})
        outputs.update({f"key{key}": x, f"target{key}_0": pair[0], f"target{key}_1": pair[1]})
        dictionary.extend([x, *pair])
    _step(steps, "memorizer_dictionary", "dictionary", inputs, outputs)
    comparisons, selections = [], []
    for sample, selection in enumerate(memo["selections"]):
        inputs = dict(sample=sample, x=selection["comparisons"][0]["x"], noMatch=-1)
        outputs = {}
        for key, comparison in enumerate(selection["comparisons"]):
            inputs[f"key{key}"] = comparison["key"]
            outputs[f"equal{key}"] = comparison["equal"]
            outputs[f"match{key}"] = comparison["match"]
            comparisons.extend(comparison[name] for name in ("x", "key", "equal", "oldMatch", "match"))
        _step(steps, f"memorizer_scan_{sample}", "scan", inputs, outputs)
        match = selection["match"]
        inputs = dict(sample=sample, match=match, prepared0=memo["preparedPredictions"][2 * sample],
                      prepared1=memo["preparedPredictions"][2 * sample + 1])
        if match != -1:
            inputs.update(matchedDictionary0=memo["dictionary"][match][1], matchedDictionary1=memo["dictionary"][match][2])
        # Physical Dictionary[4,3] target positions skip x; fallback uses stride2.
        index0 = selection["sourceIndex0"]
        source0, source1 = selection["sourceValues"]
        outputs = dict(sourceKind=selection["sourceKind"],
                       sourceSample=selection["sourceRow"], sourceIndex0=index0, sourceIndex1=selection["sourceIndex1"],
                       source0=source0, source1=source1,
                       prediction0=selection["prediction"][0], prediction1=selection["prediction"][1])
        selections.extend([match, *outputs.values()])
        _step(steps, f"memorizer_select_{sample}", "select", inputs, outputs)
    measured = _loss_records(memo["losses"], memo["predictions"], 1, "memorizer", steps)
    return [_tensor("memorizer_Dictionary", "Dictionary", dictionary),
            _tensor("memorizer_Comparisons", "Comparisons", comparisons),
            _tensor("memorizer_Selections", "Selections", selections),
            _tensor("memorizer_Predictions", "MemorizerPredictions", memo["predictions"]),
            _tensor("memorizer_Matches", "Matches", memo["matches"]), *measured]


def derive_iv55(value):
    """Bind actual independent scalar evidence to the complete adopted root."""
    try:
        evidence = mechanics_experiment(value)
        raw, data = evidence["state"], evidence["data"]
        pre, adapt, fresh = evidence["pre"], evidence["prepared"], evidence["fresh"]
        memo = evidence["memorizer"]
        trainable = sum(adapt["mask"])
        steps, tensors = [], []
        _step(steps, "setup", "setup", raw.copy(),
              dict(storedParameters=4, trainableAdaptParameters=trainable, fixedFeatures=2,
                   outputsPerSample=2, trainSamples=4, validationSamples=4, preEta=0.5))
        for sample, row in enumerate(evidence["construction"]):
            inputs = dict(sample=sample, training=int(sample < 4), x=row["x"], positiveZero=row["zero"],
                          positiveHalf=row["positiveScale"], negativeHalf=row["negativeScale"])
            outputs = dict(negatedX=row["negativeX"])
            outputs.update({key: row[key] for key in ("phiPlus", "phiMinus", "preTarget0", "preTarget1", "scaledMinus", "adaptTarget0", "scaledPlus", "adaptTarget1")})
            _step(steps, f"data_{sample}", "data", inputs, outputs)
        tensors.extend([_tensor("Data", "Data", [entry for row in data for entry in row]),
                        _tensor("AdaptMask", "AdaptMask", adapt["mask"])])
        for number, (key, cohort) in enumerate((("pre", pre), ("adapt", adapt), ("fresh", fresh))):
            _cohort_records(cohort, number, key, data, steps, tensors)
        tensors.extend(_memorizer_records(memo, steps))
        p, u = raw["preUpdates"], raw["updates"]
        k, s = p + 2 * u, p + 2 * u + 3
        measured = 8 * (s + 1)
        work = dict(
            featureMaps=len(data), featureNegations=len(data), featureMaxSelections=2 * len(data),
            preTargetCopies=2 * len(data), adaptTargetScalings=2 * len(data), adaptTargetAdditions=2 * len(data),
            preparedWeightCopies=len(pre["stages"][-1]["weights"]), pretrainingStages=len(pre["stages"]),
            preparedAdaptStages=len(adapt["stages"]), freshAdaptStages=len(fresh["stages"]),
            stageCount=s, forwardSampleEvaluations=8 * s, forwardProducts=32 * s, forwardSums=16 * s,
            gradientBatches=s, gradientContractions=4 * s, gradientRowContributions=4 * s, gradientProducts=16 * s,
            optimizerBatches=k, usedForUpdateRows=4 * k, storedCoordinateUpdateRecords=4 * k,
            enabledCoordinateUpdates=4 * p + 2 * u * trainable, finalDiagnosticBatches=3,
            lossSampleEvaluations=measured, lossComponentErrors=2 * measured, lossSquares=2 * measured,
            lossHalfDivisions=2 * measured, lossOutputSums=measured, orderedLossAdditions=measured,
            datasetMeanDivisions=2 * (s + 1), memorizerComparisons=len(data) * 4,
            memorizerSelections=len(memo["predictions"]) // 2,
            memorizerMatches=sum(match != -1 for match in memo["matches"]),
            memorizerMisses=sum(match == -1 for match in memo["matches"]),
            dictionaryExtraSlots=12, retainedPreparedWeights=len(pre["stages"][-1]["weights"]),
            memorizerForwardEvaluations=0, memorizerGradientBatches=0, memorizerOptimizerBatches=0)
        pf, af, ff = pre["stages"][-1], adapt["stages"][-1], fresh["stages"][-1]
        metrics = dict(fineTunedValidationLoss=af["validationHalfMSE"], freshValidationLoss=ff["validationHalfMSE"],
                       memorizerValidationLoss=memo["validationHalfMSE"], fineTunedTrainLoss=af["trainHalfMSE"],
                       freshTrainLoss=ff["trainHalfMSE"], memorizerTrainLoss=memo["trainHalfMSE"])
        finish_inputs = {**raw, "trainableAdaptParameters": trainable, **metrics, **work}
        _step(steps, "finish", "finish", finish_inputs, {**metrics, **work})
        outputs = dict(fineTunedValidationLoss=metrics["fineTunedValidationLoss"], freshValidationLoss=metrics["freshValidationLoss"],
                       memorizerValidationLoss=metrics["memorizerValidationLoss"], trainableAdaptParameters=trainable,
                       **raw, storedParameters=4, fixedFeatures=2, outputsPerSample=2, trainSamples=4, validationSamples=4, preEta=0.5,
                       pretrainingTrainLoss=pf["trainHalfMSE"], pretrainingValidationLoss=pf["validationHalfMSE"],
                       preparedInitialTrainLoss=adapt["stages"][0]["trainHalfMSE"],
                       preparedInitialValidationLoss=adapt["stages"][0]["validationHalfMSE"],
                       freshInitialTrainLoss=fresh["stages"][0]["trainHalfMSE"],
                       freshInitialValidationLoss=fresh["stages"][0]["validationHalfMSE"],
                       fineTunedTrainLoss=metrics["fineTunedTrainLoss"], freshTrainLoss=metrics["freshTrainLoss"], memorizerTrainLoss=metrics["memorizerTrainLoss"])
        for prefix, evaluated in (("pre", pf), ("fine", af), ("fresh", ff)):
            outputs.update({f"{prefix}Weight{i}": value for i, value in enumerate(evaluated["weights"])})
        outputs.update(work)
        outputs.update(frames=len(steps), tensorCount=len(tensors))
        for step in steps:
            for key, entry in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                if alias in outputs:
                    raise RuntimeError("IV55 output aliases must be unique.")
                outputs[alias] = entry
        # Repeated evidence is detached too: callers cannot mutate another copy.
        return _reference.deepcopy(dict(status="defined", outputs=outputs, steps=steps, tensors=tensors, texts=_texts(raw)))
    except NumericalFault as fault:
        return dict(status="unavailable", code=fault.code, reason=str(fault))


def strict_json(source):
    """Reject ambiguous JSON objects/constants and retain the word of JSON -0."""
    import json

    def pairs(entries):
        result = {}
        for key, value in entries:
            if key in result:
                raise ValueError("Duplicate JSON object key.")
            result[key] = value
        return result

    def constant(_value):
        raise ValueError("Nonfinite JSON constant.")

    def integer(token):
        return -0.0 if token == "-0" else int(token)

    return json.loads(source, object_pairs_hook=pairs, parse_constant=constant, parse_int=integer)


def run():
    """Default/JSON/stdin queries run no checks; --self-check is explicit."""
    import json
    import sys
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()  # Deliberate dispatch, outside parse and query catches.
        print("IV55 canonical source self-checks completed (8 terminal checks).")
        return 0
    if len(args) > 1:
        print("Usage: iv55.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV55)
    else:
        source = sys.stdin.read() if args[0] == "-" else args[0]
        try:
            value = strict_json(source)
        except ValueError as fault:
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    # No parsing catch encloses semantic evaluation, serialization or self-checks.
    print(json.dumps(derive_iv55(value), allow_nan=False))
    return 0


def check_public_record():
    """Adopted ordering, complete aliases, retained words and physical sources."""
    summaries = (
        "fineTunedValidationLoss freshValidationLoss memorizerValidationLoss trainableAdaptParameters "
        "preUpdates updates scope eta storedParameters fixedFeatures outputsPerSample trainSamples validationSamples preEta "
        "pretrainingTrainLoss pretrainingValidationLoss preparedInitialTrainLoss preparedInitialValidationLoss "
        "freshInitialTrainLoss freshInitialValidationLoss fineTunedTrainLoss freshTrainLoss memorizerTrainLoss "
        "preWeight0 preWeight1 preWeight2 preWeight3 fineWeight0 fineWeight1 fineWeight2 fineWeight3 "
        "freshWeight0 freshWeight1 freshWeight2 freshWeight3 "
        "featureMaps featureNegations featureMaxSelections preTargetCopies adaptTargetScalings adaptTargetAdditions "
        "preparedWeightCopies pretrainingStages preparedAdaptStages freshAdaptStages stageCount forwardSampleEvaluations "
        "forwardProducts forwardSums gradientBatches gradientContractions gradientRowContributions gradientProducts "
        "optimizerBatches usedForUpdateRows storedCoordinateUpdateRecords enabledCoordinateUpdates finalDiagnosticBatches "
        "lossSampleEvaluations lossComponentErrors lossSquares lossHalfDivisions lossOutputSums orderedLossAdditions "
        "datasetMeanDivisions memorizerComparisons memorizerSelections memorizerMatches memorizerMisses "
        "dictionaryExtraSlots retainedPreparedWeights memorizerForwardEvaluations memorizerGradientBatches "
        "memorizerOptimizerBatches frames tensorCount"
    ).split()
    assert len(summaries) == 76
    for p in range(4):
        for u in range(4):
            for scope in (0, 1):
                raw = dict(preUpdates=p, updates=u, scope=scope, eta=0.5)
                record = derive_iv55(raw)
                assert tuple(record) == ("status", "outputs", "steps", "tensors", "texts")
                assert record["status"] == "defined"
                outputs, steps, tensors = record["outputs"], record["steps"], record["tensors"]
                k, s = p + 2 * u, p + 2 * u + 3
                assert len(steps) == outputs["frames"] == 112 + 29 * k
                assert len(tensors) == outputs["tensorCount"] == 52 + 12 * k
                assert len(outputs) == 904 + 174 * k and len(record["texts"]) == 35
                assert list(outputs)[:76] == summaries
                assert outputs["gradientRowContributions"] == 4 * s
                assert outputs["gradientProducts"] == 16 * s
                assert outputs["enabledCoordinateUpdates"] == 4 * p + 2 * u * (4 if scope == 0 else 2)
                assert record["texts"]["cohortLabels"][1] == (
                    "Prepared start: no pretraining steps" if p == 0 else "Adaptation from actual pretraining")
                aliases = []
                for step in steps:
                    assert tuple(step) == ("id", "label", "equation", "explanation", "inputs", "outputs")
                    for key, value in step["outputs"].items():
                        alias = f"{step['id']}_{key}"
                        aliases.append(alias)
                        assert _reference._word(outputs[alias]) == _reference._word(value)
                assert list(outputs)[76:] == aliases and len(set(aliases)) == len(aliases)
                assert len({step["id"] for step in steps}) == len(steps)
                assert len({tensor["id"] for tensor in tensors}) == len(tensors)
                for tensor in tensors:
                    assert tuple(tensor) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
                    assert len(tensor["shape"]) == len(tensor["axes"])
                    cells = 1
                    for dimension in tensor["shape"]:
                        assert 1 <= dimension <= 64
                        cells *= dimension
                    assert len(tensor["values"]) == cells <= 4096
                    integer = tensor["id"] == "AdaptMask" or tensor["id"].endswith(("_Mask", "_Matches"))
                    assert tensor["dtype"] == ("int32" if integer else "float64")
                    assert tensor["precision"] == (0 if integer else 8)
                by_id = {tensor["id"]: tensor for tensor in tensors}
                source_predictions = by_id[f"pre_stage_{p}_Predictions"]["values"]
                dictionary = by_id["memorizer_Dictionary"]["values"]
                for sample in range(8):
                    select = next(step for step in steps if step["id"] == f"memorizer_select_{sample}")
                    assert tuple(select["outputs"]) == ("sourceKind", "sourceSample", "sourceIndex0", "sourceIndex1", "source0", "source1", "prediction0", "prediction1")
                    assert tuple(select["inputs"]) == (("sample", "match", "prepared0", "prepared1", "matchedDictionary0", "matchedDictionary1")
                                                       if sample < 4 else ("sample", "match", "prepared0", "prepared1"))
                    chosen = select["outputs"]
                    assert chosen["sourceIndex0"] == (3 * sample + 1 if sample < 4 else 2 * sample)
                    assert chosen["sourceIndex1"] == chosen["sourceIndex0"] + 1
                    storage = dictionary if sample < 4 else source_predictions
                    _same_words([chosen["source0"], chosen["source1"]],
                                [storage[chosen["sourceIndex0"]], storage[chosen["sourceIndex1"]]])
                for name, requested in (("pre", p), ("adapt", u), ("fresh", u)):
                    stats = [step for step in steps if step["id"].startswith(f"{name}_stage_") and step["id"].endswith("_stats")]
                    assert len(stats) == requested + 1
                    assert sum(step["outputs"]["diagnosticOnly"] for step in stats) == 1
                    for stage, step in enumerate(stats):
                        for field in ("trainHalfMSE", "validationHalfMSE"):
                            _same_words([step["inputs"][field]], [step["outputs"][field]])
                        _same_words([step["inputs"][f"weight{i}"] for i in range(4)],
                                    by_id[f"{name}_stage_{stage}_Weights"]["values"])
                finish = steps[-1]
                for field, value in finish["outputs"].items():
                    assert _reference._word(finish["inputs"][field]) == _reference._word(value)
    for eta in (0.0, -0.0, float.fromhex("0x0.0000000000001p-1022"), 0.1, 2.0):
        record = derive_iv55(dict(preUpdates=3, updates=3, scope=1, eta=eta))
        assert record["status"] == "defined"
        _same_words([record["outputs"]["eta"], record["steps"][0]["inputs"]["eta"], record["steps"][-1]["inputs"]["eta"]], [eta] * 3)
        for step in record["steps"]:
            if "eta" in step["inputs"] and not step["id"].startswith("pre_"):
                _same_words([step["inputs"]["eta"]], [eta])
    record = derive_iv55(dict(DEFAULT_IV55))
    _same_words([record["outputs"]["fineTunedValidationLoss"], record["outputs"]["freshValidationLoss"], record["outputs"]["memorizerValidationLoss"]],
                [2892617325.0 / 34359738368.0, 18225.0 / 131072.0, 3967925.0 / 33554432.0])
    source = record["tensors"][0]["values"][0]
    record["tensors"][0]["values"][0] = 123.0
    assert record["steps"][1]["inputs"]["x"] == source
    record["steps"][0]["outputs"]["storedParameters"] = 123
    assert record["outputs"]["setup_storedParameters"] == 4
    for raw, code, reason in (
            (None, "INVALID_INPUT", "state must be a plain object."),
            ({}, "INVALID_INPUT", "state must have exactly preUpdates, updates, scope, eta as own fields."),
            ({**dict(DEFAULT_IV55), "preUpdates": 4}, "INVALID_INPUT", "preUpdates must be an integer from 0 to 3."),
            ({**dict(DEFAULT_IV55), "updates": 0.5}, "INVALID_INPUT", "updates must be an integer from 0 to 3."),
            ({**dict(DEFAULT_IV55), "scope": 2}, "INVALID_INPUT", "scope must be numeric 0 or 1."),
            ({**dict(DEFAULT_IV55), "updates": 0, "eta": 3}, "INVALID_INPUT", "eta must be between 0 and 2."),
            ({**dict(DEFAULT_IV55), "preUpdates": 10 ** 400, "eta": True}, "NONFINITE", "eta must be an actual finite number.")):
        assert derive_iv55(raw) == dict(status="unavailable", code=code, reason=reason)


def check_query_check_isolation():
    """Import/query graph has no reachable self-check, even through the CLI."""
    import contextlib
    import io
    import sys
    names = ("source_self_check", "check_raw_guards", "check_hand_anchors", "check_helper_guards_and_words",
             "check_memorizer", "check_controls_and_structure", "check_public_record",
             "check_query_check_isolation", "check_cli_boundary")
    saved = {name: globals()[name] for name in names}
    original_argv, original_stdin = sys.argv, sys.stdin

    def forbidden_check(*_args, **_kwargs):
        raise AssertionError("An ordinary query reached a self-check.")

    try:
        for name in names:
            globals()[name] = forbidden_check
        assert derive_iv55(dict(DEFAULT_IV55))["status"] == "defined"
        assert derive_iv55(None)["status"] == "unavailable"
        for args, source in (([], ""), (["{}"], ""), (["-"], '{"preUpdates":0,"updates":0,"scope":1,"eta":-0}'), (["{"], "")):
            sys.argv, sys.stdin = ["iv55.py", *args], io.StringIO(source)
            with contextlib.redirect_stdout(io.StringIO()):
                assert run() == 0
    finally:
        globals().update(saved)
        sys.argv, sys.stdin = original_argv, original_stdin


def check_cli_boundary():
    """Known parse faults return JSON; unexpected semantic/resource errors escape."""
    import contextlib
    import io
    import json
    import sys
    saved_argv, saved_stdin = sys.argv, sys.stdin

    def invoke(args, source=""):
        sys.argv, sys.stdin = ["iv55.py", *args], io.StringIO(source)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            status = run()
        return status, out.getvalue(), err.getvalue()

    try:
        for args, source in (([], ""), (["-"], '{"preUpdates":0,"updates":0,"scope":1,"eta":-0}'),
                             (['{"preUpdates":2,"updates":1,"scope":0,"eta":0.5}'], "")):
            code, output, error = invoke(args, source)
            assert code == 0 and not error
            value = json.loads(output)
            assert value["status"] == "defined"
            if args == ["-"]:
                _same_words([value["outputs"]["eta"]], [-0.0])
        for source in ("{", "{} {}", '{"eta":0,"eta":1}', "NaN", "Infinity", "-Infinity", "1" * 5000):
            code, output, error = invoke([source])
            assert code == 0 and not error
            result = json.loads(output)
            assert tuple(result) == ("status", "code", "reason")
            assert result["status"] == "unavailable" and result["code"] == "INVALID_INPUT"
        for source in ("{}", "null", "[]", "true", '{"preUpdates":2,"updates":1,"scope":0,"eta":1e999}'):
            code, output, error = invoke([source])
            assert code == 0 and not error and json.loads(output)["status"] == "unavailable"
        code, output, error = invoke(["{}", "{}"])
        assert code == 2 and not output and "Usage:" in error
        original_semantics = globals()["mechanics_experiment"]
        try:
            for fault in (RuntimeError("unexpected semantics"), json.JSONDecodeError("semantic sentinel", "", 0)):
                def broken_semantics(_value):
                    raise fault
                globals()["mechanics_experiment"] = broken_semantics
                try:
                    invoke(["{}"])
                except type(fault) as raised:
                    assert raised is fault
                else:
                    raise AssertionError("Semantic failure was caught as a query result.")
        finally:
            globals()["mechanics_experiment"] = original_semantics
        original_parser = globals()["strict_json"]
        try:
            for fault in (OverflowError("parser sentinel"), RecursionError("parser sentinel")):
                def broken_parser(_source):
                    raise fault
                globals()["strict_json"] = broken_parser
                try:
                    invoke(["{}"])
                except type(fault) as raised:
                    assert raised is fault
                else:
                    raise AssertionError("Unknown parser/resource failure was swallowed.")
        finally:
            globals()["strict_json"] = original_parser
        original_check = globals()["source_self_check"]
        calls = []
        try:
            def explicit_check():
                calls.append("explicit")
            globals()["source_self_check"] = explicit_check
            code, output, error = invoke(["--self-check"])
            assert code == 0 and not error and calls == ["explicit"]
            assert "8 terminal checks" in output
            sentinel = AssertionError("explicit check sentinel")
            def failed_check():
                raise sentinel
            globals()["source_self_check"] = failed_check
            try:
                invoke(["--self-check"])
            except AssertionError as raised:
                assert raised is sentinel
            else:
                raise AssertionError("Self-check failure was swallowed.")
        finally:
            globals()["source_self_check"] = original_check
    finally:
        sys.argv, sys.stdin = saved_argv, saved_stdin


if __name__ == "__main__":
    raise SystemExit(run())
