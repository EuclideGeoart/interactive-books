"""IV54 complete canonical lesson record — SOURCE ONLY, ALL EXECUTION UNRUN.

The adjacent NumPy/scalar helper computes real evidence; this module binds its
saved operands to the adopted ordered root, trace, tensors and learner texts.
No TS parser, oracle, old neural kernel or generated answer is imported.

After explicit owner runtime clearance only:
  python3 code/python/p13/iv54.py
  python3 code/python/p13/iv54.py '{"capacity":0,"updates":1,"corrupt":0,"eta":0.25}'
  python3 code/python/p13/iv54.py -  # one complete JSON replacement from stdin
  python3 code/python/p13/iv54.py --self-check

Import and ordinary queries never call source_self_check or its check leaves.
"""
from copy import deepcopy
import importlib.util
import json
from pathlib import Path
import sys

_spec = importlib.util.spec_from_file_location(
    "_p13_iv54_generalization", Path(__file__).resolve().with_name("generalization_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent generalization_reference.py")
_reference = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_reference)
DEFAULT_IV54 = _reference.DEFAULT_IV54
NumericalFault = _reference.NumericalFault
mechanics_experiment = _reference.mechanics_experiment
evaluate_generalization = _reference.evaluate_generalization


def _texts():
    """Literal transcription of the actual owner-adopted A public inventory."""
    return dict(
        trainingScope='A smaller scalar regression network with two fixed ReLU features and three stored readout coordinates. All actual stages0..updates are evaluated; the final gradient is diagnostic. This is not full Transformer or LLM training.',
        dataPolicy='Authored nonzero training x=[-1,-0.5,0.5,1] and distinct validation x=[-0.75,-0.25,0.25,0.75]. Clean truth is abs(x). Corrupt1 replaces only the first observed training target1 with1.5. Validation remains clean and never supplies gradients.',
        capacityPolicy='Capacity0 enables aPlus,b and freezes aMinus at positive zero; capacity1 enables all three. Both fixed features, both forward products and all three mathematical gradients are computed in either capacity. This is representational capacity, not a hardware speed claim.',
        objectivePolicy='Prediction=(aPlus*phiPlus+aMinus*phiMinus)+b. Each loss computes error=prediction-target, square=error*error, half=square/2. Each four-point mean accumulates those half-losses from floating positive zero in sample order, then divides by4. Observed and clean training losses are computed separately even when equal.',
        gradientPolicy='All three mathematical derivatives use only the current observed training errors. Feature coordinates sum feature*error in row order and divide by4; bias sums errors directly and divides by4. The derivative concerns the underlying real quadratic at represented theta, not rounding discontinuities. Effective gradients use a conditional selector with frozen positive zero.',
        updatePolicy='Each coordinate computes delta=eta*effective, proposed=old-delta, committed=enabled?proposed:positiveZero. All three proposals use the same old theta and gradient, then commit together. Eta0 still performs every requested transition. Every following stage genuinely reevaluates all eight samples, including final theta.',
        evaluationPolicy='The four omission means each sum the other three saved validation half-losses from positive zero in original index order, then divide by3. No retraining, resplit or extra prediction occurs. Their actual minimum/maximum are descriptive membership sensitivity, not a confidence interval or population error bound.',
        computePolicy='Work counts report actual feature maps, evaluated samples, gradient batches including the final diagnostic, row contributions, optimizer batches, stored/enabled coordinate updates and omission means. They are algorithmic counts, not FLOPs, timing, throughput, benchmarks or a scaling law.',
        numericPolicy='Separate binary64 round-to-nearest ties-to-even +,-,*,/ with gradual underflow and no fused multiply-add; fixed-input max/abs and explicit comparisons. All inputs and intermediates are finite-checked. Arbitrary valid eta can round or underflow; signed zero is preserved, including raw eta and delta/proposal records.',
        diagnosticPolicy='A centered gradient comparison with h=2^-12 has an exact arithmetic proof only for eta1/4 or2, stages0..3, either capacity or corruption choice, and enabled coordinates. The observed-training objective is quadratic. The proof covers distinct endpoints and every operation; signed-zero words need separate treatment. It does not extend to arbitrary learning rates.',
        scientificLimits='The grid is authored, not random, IID or population-representative; there is no unseen test set. More capacity or updates need not improve validation. A corrupted first step can accidentally lower this validation mean: noisy6969/131072 versus clean8381/131072. Repeated selection can overfit this same validation set. This toy cannot establish universal LLM scaling or frontier performance.',
        provenance='Authored toy inputs, clean abs(x) labels, one explicit optional wrong observed training label, positive-zero initialization and future live deterministic computation. Source authorship is not a claim that training or a historical measurement has already run.',
        rawFields=['capacity', 'updates', 'corrupt', 'eta'],
        parameterKeys=['aPlus', 'aMinus', 'b'],
        dataFields=['x', 'phiPlus', 'phiMinus', 'cleanTarget', 'observedTarget'],
        sampleKeys=['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
        forwardFields=['productPlus', 'productMinus', 'featureSum', 'prediction'],
        trainLossFields=['observedTarget', 'observedError', 'observedSquare', 'observedHalf', 'cleanTarget', 'cleanError', 'cleanSquare', 'cleanHalf'],
        validationLossFields=['cleanTarget', 'cleanError', 'cleanSquare', 'cleanHalf'],
        objectiveKeys=['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE'],
        gradientRowFields=['contribution', 'sum'],
        omissionRowFields=['includedIndex', 'loss', 'sum'],
        rangeFields=['value', 'oldMinimum', 'oldMaximum', 'lower', 'higher', 'minimum', 'maximum'],
        endpointKeys=['minimum', 'maximum'],
        updateFields=['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
        stageFields=['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE', 'omissionMinimum', 'omissionMaximum', 'diagnosticOnly', 'hasNextUpdate'],
    )


def _step(steps, identifier, label, equation, explanation, inputs, outputs):
    """Copy retained arithmetic; binding never recomputes a model operation."""
    if not identifier or any(step['id'] == identifier for step in steps):
        raise NumericalFault('INVALID_INPUT', 'Trace IDs must be nonempty and unique.')
    for key, value in (*inputs.items(), *outputs.items()):
        _reference._finite(value, key)
    if len(steps) >= 512:
        raise NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.')
    steps.append(deepcopy(dict(id=identifier, label=label, equation=equation,
                               explanation=explanation, inputs=inputs, outputs=outputs)))


def _tensor(identifier, shape, axes, values, provenance, dtype='float64', precision=8):
    # All dimensions here are fixed by the bounded retained evidence inventory.
    return dict(id=identifier, shape=shape[:], axes=axes[:], dtype=dtype,
                values=values[:], provenance=provenance, precision=precision)


def _bind_evaluation(evaluated, data, capacity, steps, tensors, prefix):
    """Publish the saved eight-row evaluation in adopted step/tensor order."""
    theta = evaluated['theta']
    forward_rows, train_loss_rows, validation_loss_rows = [], [], []
    for i, sample in enumerate(evaluated['samples']):
        row = data[i]
        forward = dict(productPlus=sample['plusProduct'], productMinus=sample['minusProduct'],
                       featureSum=sample['featureSum'], prediction=sample['prediction'])
        forward_rows.extend(forward.values())
        _step(steps, f'{prefix}_forward_{i}', 'Evaluate both fixed features at the same current theta',
              'productPlus=aPlus*phiPlus; productMinus=aMinus*phiMinus; featureSum=productPlus+productMinus; prediction=featureSum+b',
              'Both products are performed in either capacity. Bias is added last; all eight rows use the same unchanged theta.',
              dict(sample=i, x=row['x'], phiPlus=row['phiPlus'], phiMinus=row['phiMinus'],
                   aPlus=theta[0], aMinus=theta[1], b=theta[2]), forward)
        clean = sample['clean']
        losses = dict(cleanError=clean['error'], cleanSquare=clean['square'], cleanHalf=clean['half'])
        if i < 4:
            observed = sample['observed']
            losses.update(observedError=observed['error'], observedSquare=observed['square'], observedHalf=observed['half'])
            train_loss_rows.extend([observed['target'], observed['error'], observed['square'], observed['half'],
                                    clean['target'], clean['error'], clean['square'], clean['half']])
            _step(steps, f'{prefix}_loss_{i}', 'Compute separate observed and clean training losses',
                  'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2; observedError=prediction-observedTarget; observedSquare=observedError*observedError; observedHalf=observedSquare/2',
                  'Both sets of arithmetic are actually evaluated, even when the targets coincide. Only observed errors enter the optimizer.',
                  dict(sample=i, prediction=sample['prediction'], observedTarget=observed['target'], cleanTarget=clean['target'], divisor=2.0), losses)
        else:
            validation_loss_rows.extend([clean['target'], clean['error'], clean['square'], clean['half']])
            _step(steps, f'{prefix}_loss_{i}', 'Compute a held-out clean validation loss',
                  'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2',
                  'Validation never enters the training gradient. This is a real current-theta prediction, including at the final evaluated stage.',
                  dict(sample=i, prediction=sample['prediction'], cleanTarget=clean['target'], divisor=2.0), losses)
    means = []
    for name, key in (('observed_mean', 'observedTrain'), ('clean_mean', 'cleanTrain'), ('validation_mean', 'validation')):
        reduction = evaluated[key]
        inputs = dict(initialSum=reduction['initialSum'], divisor=reduction['divisor'])
        outputs = {}
        for i, addition in enumerate(reduction['additions']):
            inputs[f'loss{i}'] = addition['value']
            outputs[f'sum{i}'] = addition['sum']
        outputs['mean'] = reduction['mean']
        means.append(reduction['mean'])
        _step(steps, f'{prefix}_{name}', 'Average four saved per-point half-losses in order',
              'sum starts at +0; sum0=sum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4',
              'The association is sum(error squared divided by two) divided by four. Display rounding is never used as an operand.', inputs, outputs)
    gradient_rows = []
    for coordinate, gradient in enumerate(evaluated['gradients']):
        reduction = gradient['contraction']
        inputs = dict(coordinate=coordinate, initialSum=reduction['initialSum'], divisor=reduction['divisor'])
        outputs = {}
        for i, contribution in enumerate(gradient['contributions']):
            inputs[f'error{i}'] = contribution['error']
            if coordinate < 2:
                inputs[f'feature{i}'] = contribution['feature']
                outputs[f'product{i}'] = contribution['product']
            addition = reduction['additions'][i]
            outputs[f'sum{i}'] = addition['sum']
            gradient_rows.extend([addition['value'], addition['sum']])
        outputs['gradient'] = reduction['mean']
        equation = ('product_i=feature_i*observedError_i; sum starts at +0; sum_i=sum_previous+product_i in row order; gradient=sum3/4'
                    if coordinate < 2 else 'sum starts at +0; sum_i=sum_previous+observedError_i in row order; gradient=sum3/4')
        _step(steps, f'{prefix}_gradient_{coordinate}', 'Differentiate the observed training objective', equation,
              'All three mathematical gradients are evaluated, including the frozen coordinate and the final diagnostic stage. The bias sums errors directly without invented products.', inputs, outputs)
    mathematical, effective, mask = evaluated['mathematicalGradient'], evaluated['effectiveGradient'], evaluated['mask']
    _step(steps, f'{prefix}_gate', 'Select the enabled optimizer coordinates',
          'mask=[1,capacity==1?1:0,1]; effective_j=mask_j==1?mathematical_j:+0',
          'This is a conditional selector, not a multiplication or a claim that a frozen coordinate has zero mathematical derivative.',
          dict(capacity=capacity, mathematical0=mathematical[0], mathematical1=mathematical[1], mathematical2=mathematical[2], frozenZero=0.0),
          dict(mask0=mask[0], mask1=mask[1], mask2=mask[2], effective0=effective[0], effective1=effective[1], effective2=effective[2]))
    omission_rows, omission_means = [], []
    for omitted, omission in enumerate(evaluated['omissions']):
        reduction = omission['reduction']
        inputs, outputs = dict(omitted=omitted, initialSum=reduction['initialSum'], divisor=reduction['divisor']), {}
        for position, index in enumerate(omission['includedIndices']):
            addition = reduction['additions'][position]
            inputs[f'included{position}'] = index
            inputs[f'loss{position}'] = addition['value']
            outputs[f'sum{position}'] = addition['sum']
            omission_rows.extend([index, addition['value'], addition['sum']])
        outputs['mean'] = reduction['mean']
        omission_means.append(reduction['mean'])
        _step(steps, f'{prefix}_omit_{omitted}', 'Omit one saved validation loss and average the other three',
              'sum starts at +0; add the three included saved half-losses in original index order; mean=sum2/3',
              'No retraining, resplit or extra forward evaluation occurs. Division by three is generally rounded binary64; these overlapping subsets describe membership sensitivity.', inputs, outputs)
    range_rows = []
    for comparison in evaluated['comparisons']:
        value, old_minimum, old_maximum = comparison['candidate'], comparison['oldMinimum'], comparison['oldMaximum']
        lower, higher, minimum, maximum = comparison['less'], comparison['greater'], comparison['minimum'], comparison['maximum']
        range_rows.extend([value, old_minimum, old_maximum, lower, higher, minimum, maximum])
        _step(steps, f"{prefix}_range_{comparison['index']}", 'Compare actual omission means to the running range',
              'lower=value<oldMinimum; higher=value>oldMaximum; minimum=lower?value:oldMinimum; maximum=higher?value:oldMaximum',
              'Initialize both endpoints from omission mean zero, then compare means one through three. The resulting descriptive range is not a confidence interval.',
              dict(omission=comparison['index'], value=value, oldMinimum=old_minimum, oldMaximum=old_maximum),
              dict(lower=lower, higher=higher, minimum=minimum, maximum=maximum))
    tensors.extend([
        _tensor(f'{prefix}_Theta', [3], ['Coordinate'], theta, 'Actual saved represented theta in aPlus,aMinus,b order; no raw-editor bounds on derived coordinates.'),
        _tensor(f'{prefix}_Forward', [8, 4], ['Sample', 'ForwardField'], forward_rows, 'Actual two products, feature sum and bias-last prediction, in texts.forwardFields order.'),
        _tensor(f'{prefix}_TrainLoss', [4, 8], ['TrainSample', 'TrainLossField'], train_loss_rows, 'Actual separately computed observed and clean fields in texts.trainLossFields order; authored truth remains distinct from optimizer labels.'),
        _tensor(f'{prefix}_ValidationLoss', [4, 4], ['ValidationSample', 'ValidationLossField'], validation_loss_rows, 'Actual clean validation fields in texts.validationLossFields order; never gradient targets.'),
        _tensor(f'{prefix}_Means', [3], ['Objective'], means, 'Ordered observed training, clean training, clean validation half-MSE; each averages four saved half-losses.'),
        _tensor(f'{prefix}_GradientRows', [3, 4, 2], ['Coordinate', 'TrainSample', 'GradientRowField'], gradient_rows, 'Actual contribution and ordered partial sum; feature products for coordinates0/1, direct error contributions for bias2.'),
        _tensor(f'{prefix}_MathematicalGradient', [3], ['Coordinate'], mathematical, 'All three observed-objective derivatives at the same saved theta; final-stage values are diagnostic.'),
        _tensor(f'{prefix}_EffectiveGradient', [3], ['Coordinate'], effective, 'Actual conditional optimizer selection; disabled coordinate is floating positive zero.'),
        _tensor(f'{prefix}_OmissionRows', [4, 3, 3], ['Omission', 'IncludedPosition', 'OmissionRowField'], omission_rows, 'Included original index, saved loss and actual ordered partial sum; no total-minus-omitted shortcut.'),
        _tensor(f'{prefix}_OmissionMeans', [4], ['Omission'], omission_means, 'Four actual division-by-three means in omitted-index order, generally rounded binary64.'),
        _tensor(f'{prefix}_RangeComparisons', [3, 7], ['Comparison', 'RangeField'], range_rows, 'Actual comparison operands, numeric flags and selected endpoints in texts.rangeFields order.'),
        _tensor(f'{prefix}_OmissionRange', [2], ['Endpoint'], [evaluated['minimum'], evaluated['maximum']], 'Minimum then maximum of the four actual omission means; descriptive membership sensitivity only.'),
    ])


def _defined_record(evidence):
    raw, data, stages, transitions = evidence['raw'], evidence['data'], evidence['stages'], evidence['updates']
    steps, tensors = [], []
    enabled = evidence['enabledParameters']
    mask = stages[0]['mask']
    _step(steps, 'setup', 'Declare the bounded training and validation experiment',
          'capacity0:2 enabled; capacity1:3 enabled; always3 stored; train4; validation4; fixedFeatures2',
          'Every raw finite-number check precedes every finite domain check, including controls inactive at zero updates. This smaller regression readout bridges from IV52 without claiming full model training.',
          raw.copy(), dict(storedParameters=3, enabledParameters=enabled, trainSamples=4, validationSamples=4, fixedFeatures=2))
    for i, row in enumerate(data):
        _step(steps, f'data_{i}', 'Compute fixed ReLU features and authored targets',
              'negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); cleanTarget=abs(x); observedTarget=corrupted?1.5:cleanTarget',
              'All eight nonzero inputs are authored and distinct. Only the first training label can be corrupted; validation labels remain clean. These fixed features are computed once.',
              dict(sample=i, training=int(i < 4), x=row['x'], zero=row['zero'], corrupt=raw['corrupt'], corruptTarget=1.5),
              dict(negatedX=row['negativeX'], phiPlus=row['phiPlus'], phiMinus=row['phiMinus'], cleanTarget=row['cleanTarget'],
                   corrupted=row['corrupted'], observedTarget=row['observedTarget'] if i < 4 else row['cleanTarget']))
    initial = evidence['initialTheta']
    _step(steps, 'initial', 'Initialize all stored coordinates at positive zero',
          'theta=[+0,+0,+0]; mask=[1,capacity==1?1:0,1]',
          'Every raw edit starts this experiment again from these initial coordinates. Inspection does not warm-start or change its numerical record.',
          dict(capacity=raw['capacity'], positiveZero=0.0),
          dict(theta0=initial[0], theta1=initial[1], theta2=initial[2], mask0=mask[0], mask1=mask[1], mask2=mask[2]))
    data_values = []
    for i, row in enumerate(data):
        data_values.extend([row['x'], row['phiPlus'], row['phiMinus'], row['cleanTarget'],
                            row['observedTarget'] if i < 4 else row['cleanTarget']])
    tensors.extend([
        _tensor('Data', [8, 5], ['Sample', 'DataField'], data_values, 'Actual once-computed authored data in texts.sampleKeys and texts.dataFields order; first four train, last four held-out validation; clean labels are abs(x).'),
        _tensor('InitialTheta', [3], ['Coordinate'], initial, 'Authored floating positive-zero readout initialization in aPlus,aMinus,b order.'),
        _tensor('EnabledMask', [3], ['Coordinate'], mask, 'Authored capacity-dependent integer selectors in aPlus,aMinus,b order; never feature or gradient multipliers.', 'int32', 0),
    ])
    stage_metrics, stage_theta = [], []
    for s, evaluated in enumerate(stages):
        prefix = f'stage_{s}'
        _bind_evaluation(evaluated, data, raw['capacity'], steps, tensors, prefix)
        means = [evaluated['observedTrain']['mean'], evaluated['cleanTrain']['mean'], evaluated['validation']['mean']]
        diagnostic_only, has_next = int(s == raw['updates']), evaluated['usedForUpdate']
        stats = [*means, evaluated['minimum'], evaluated['maximum'], diagnostic_only, has_next]
        stage_metrics.extend(means)
        stage_theta.extend(evaluated['theta'])
        tensors.append(_tensor(f'{prefix}_Stats', [7], ['StageField'], stats, 'Actual same-theta stage metrics and diagnostic/update selectors in texts.stageFields order.'))
        _step(steps, f'{prefix}_stats', 'Retain the evaluated stage and its actual update boundary',
              'all metrics belong to theta_stage; diagnosticOnly=(stage==updates); hasNextUpdate=(stage<updates)',
              'The final stage is an actual final-theta evaluation, with all three diagnostic gradients and no additional SGD update.',
              dict(stage=s, updates=raw['updates'], theta0=evaluated['theta'][0], theta1=evaluated['theta'][1], theta2=evaluated['theta'][2]),
              dict(observedTrainHalfMSE=means[0], cleanTrainHalfMSE=means[1], validationHalfMSE=means[2],
                   omissionMinimum=evaluated['minimum'], omissionMaximum=evaluated['maximum'], diagnosticOnly=diagnostic_only, hasNextUpdate=has_next))
        if has_next:
            transition = transitions[s]
            update_prefix, rows = f'update_{s + 1}', []
            for j, coordinate in enumerate(transition['coordinates']):
                old, mathematical, effective = coordinate['old'], coordinate['mathematicalGradient'], coordinate['effectiveGradient']
                enabled_coordinate = coordinate['enabled']
                delta, proposed, committed = coordinate['delta'], coordinate['proposed'], coordinate['committed']
                rows.extend([old, mathematical, effective, enabled_coordinate, delta, proposed, committed])
                _step(steps, f'{update_prefix}_coordinate_{j}', 'Propose one coordinate from the same old state',
                      'delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:+0',
                      'All three stored coordinates get real delta/proposal records. The frozen coordinate commits positive zero; no new coordinate is used to recompute another gradient.',
                      dict(coordinate=j, old=old, mathematical=mathematical, effective=effective, enabled=enabled_coordinate, eta=coordinate['eta'], frozenZero=0.0),
                      dict(delta=delta, proposed=proposed, committed=committed))
            before, after = transition['before'], transition['after']
            _step(steps, f'{update_prefix}_commit', 'Publish the three simultaneous SGD coordinates together',
                  'nextTheta=[committed0,committed1,committed2]',
                  'This completes exactly one optimizer batch. A subsequent stage genuinely reevaluates all eight samples; no final diagnostic gradient causes another update.',
                  dict(old0=before[0], old1=before[1], old2=before[2]), dict(theta0=after[0], theta1=after[1], theta2=after[2]))
            tensors.append(_tensor(f'{update_prefix}_Update', [3, 7], ['Coordinate', 'UpdateField'], rows, 'Actual old, mathematical, effective, enabled, delta, proposed, committed fields in texts.updateFields order; all proposals use the same old theta.'))
    stage_count, work = len(stages), evidence['work']
    tensors.extend([
        _tensor('StageMetrics', [stage_count, 3], ['Stage', 'Objective'], stage_metrics, 'Only actual evaluated stages0..updates in texts.objectiveKeys order; no padded, interpolated, fitted or analytic-optimum points.'),
        _tensor('StageTheta', [stage_count, 3], ['Stage', 'Coordinate'], stage_theta, 'Only actual same-stage readout coordinates in aPlus,aMinus,b order, including genuinely evaluated final theta.'),
    ])
    counts = dict(featureMaps=work['featureMaps'], stageCount=stage_count,
                  forwardSampleEvaluations=work['forwardSampleEvaluations'], gradientBatches=work['gradientBatches'],
                  gradientRowContributions=work['gradientRowContributions'], gradientContractions=work['gradientContractions'],
                  optimizerBatches=work['optimizerBatches'], usedForUpdateRows=work['usedForUpdateRows'],
                  storedCoordinateUpdateRecords=work['storedCoordinateUpdateRecords'], enabledCoordinateUpdates=work['enabledCoordinateUpdates'],
                  omissionMeans=work['omissionMeans'], rangeComparisons=work['rangeComparisons'], finalStage=stage_count - 1)
    _step(steps, 'finish', 'Report actual work and final evaluated state',
          'stageCount=actual evaluated stages; optimizerBatches=actual completed transitions; finalStage=stageCount-1',
          'Feature maps are computed once. Final diagnostic contractions count as gradient work but not optimizer work; all three stored-coordinate proposals count even when one is frozen.',
          dict(requestedUpdates=raw['updates'], enabledParameters=enabled, storedParameters=3), counts)
    final = stages[-1]
    outputs = dict(observedTrainHalfMSE=final['observedTrain']['mean'], cleanTrainHalfMSE=final['cleanTrain']['mean'],
                   validationHalfMSE=final['validation']['mean'], enabledParameters=enabled,
                   capacity=raw['capacity'], updates=raw['updates'], corrupt=raw['corrupt'], eta=raw['eta'],
                   storedParameters=3, fixedFeatures=2, trainSamples=4, validationSamples=4, **counts,
                   finalTheta0=final['theta'][0], finalTheta1=final['theta'][1], finalTheta2=final['theta'][2],
                   omissionMinimum=final['minimum'], omissionMaximum=final['maximum'], frames=len(steps), tensorCount=len(tensors))
    for step in steps:
        for key, value in step['outputs'].items():
            alias = f"{step['id']}_{key}"
            if alias in outputs:
                raise RuntimeError('IV54 output aliases must be unique.')
            outputs[alias] = value
    return deepcopy(dict(status='defined', outputs=outputs, steps=steps, tensors=tensors, texts=_texts()))


def derive_iv54(value):
    """Full public root; only the declared numerical-fault family is caught."""
    try:
        return _defined_record(mechanics_experiment(value))
    except NumericalFault as error:
        return dict(status='unavailable', code=error.code, reason=str(error))


class QueryJSONError(ValueError):
    """Known JSON lexical/duplicate-member failure, never a semantic catch."""


def _members(pairs):
    value = {}
    for key, member in pairs:
        if key in value:
            raise QueryJSONError("Duplicate JSON object members are not allowed.")
        value[key] = member
    return value


def _constant(token):
    raise QueryJSONError(f"Nonstandard JSON constant {token} is not allowed.")


def _integer(token):
    if token == "-0":
        return -0.0
    try:
        return int(token)
    except ValueError as error:
        # A decimal digit-limit failure belongs to parsing, not query semantics.
        raise QueryJSONError("JSON integer exceeds the interpreter's decimal digit limit.") from error


def parse_query(text):
    """Strict standard JSON; duplicate members at any depth are rejected."""
    return json.loads(text, object_pairs_hook=_members, parse_constant=_constant, parse_int=_integer)


def query_mechanics(value):
    """Known input/numerical faults only; unexpected backend/program errors escape."""
    try:
        evidence = mechanics_experiment(value)
    except NumericalFault as error:
        return dict(status="unavailable", code=error.code, reason=str(error))
    return dict(status="defined", evidence=evidence)


def _expect_fault(call, code):
    try:
        call()
    except NumericalFault as error:
        assert error.code == code
    else:
        raise AssertionError(f"Expected {code}")


def check_hand_anchors():
    """Independent paper fractions, not generated expected trajectories."""
    initial = mechanics_experiment(dict(capacity=1, updates=0, corrupt=0, eta=0.25))
    stage = initial["stages"][0]
    assert stage["observedTrain"]["mean"] == 5 / 16
    assert stage["cleanTrain"]["mean"] == 5 / 16
    assert stage["validation"]["mean"] == 5 / 32
    assert stage["mathematicalGradient"] == [-5 / 16, -5 / 16, -3 / 4]
    assert [row["reduction"]["mean"] for row in stage["omissions"]] == [11 / 96, 19 / 96, 19 / 96, 11 / 96]
    assert stage["minimum"] == 11 / 96 and stage["maximum"] == 19 / 96
    assert initial["updates"] == [] and initial["work"]["forwardSampleEvaluations"] == 8

    full = mechanics_experiment(dict(capacity=1, updates=1, corrupt=0, eta=0.25))
    last = full["stages"][1]
    assert last["theta"] == [5 / 64, 5 / 64, 3 / 16]
    assert last["observedTrain"]["mean"] == 10061 / 65536
    assert last["validation"]["mean"] == 8381 / 131072
    assert last["mathematicalGradient"] == [-223 / 1024, -223 / 1024, -129 / 256]
    assert last["usedForUpdate"] == 0

    restricted = mechanics_experiment(dict(capacity=0, updates=1, corrupt=0, eta=0.25))
    last = restricted["stages"][1]
    assert last["theta"] == [5 / 64, 0.0, 3 / 16]
    assert last["observedTrain"]["mean"] == 22477 / 131072
    assert last["validation"]["mean"] == 18877 / 262144
    frozen = restricted["updates"][0]["coordinates"][1]
    assert frozen["mathematicalGradient"] == -5 / 16
    assert frozen["effectiveGradient"].hex() == "0x0.0p+0"
    assert frozen["committed"].hex() == "0x0.0p+0"

    noisy = mechanics_experiment(dict(capacity=1, updates=1, corrupt=1, eta=0.25))
    assert noisy["stages"][0]["observedTrain"]["mean"] == 15 / 32
    assert noisy["stages"][0]["mathematicalGradient"] == [-5 / 16, -7 / 16, -7 / 8]
    last = noisy["stages"][1]
    assert last["theta"] == [5 / 64, 7 / 64, 7 / 32]
    assert last["observedTrain"]["mean"] == 16201 / 65536
    assert last["cleanTrain"]["mean"] == 8649 / 65536
    assert last["validation"]["mean"] == 6969 / 131072
    assert noisy["data"][0]["cleanTarget"] == 1.0 and noisy["data"][0]["observedTarget"] == 1.5
    assert all("observedTarget" not in row for row in noisy["data"][4:])
    # The corrupted first step really has LOWER validation loss in this case.
    assert last["validation"]["mean"] < full["stages"][1]["validation"]["mean"]

    default = mechanics_experiment(dict(DEFAULT_IV54))
    assert default["finalTheta"] == [543 / 4096, 543 / 4096, 321 / 1024]
    assert default["stages"][-1]["observedTrain"]["mean"] == 21563669 / 268435456
    assert default["stages"][-1]["validation"]["mean"] == 16504709 / 536870912
    overshoot = mechanics_experiment(dict(capacity=1, updates=1, corrupt=0, eta=2.0))
    assert overshoot["finalTheta"] == [5 / 8, 5 / 8, 3 / 2]
    assert overshoot["stages"][1]["observedTrain"]["mean"] == 765 / 1024
    assert overshoot["stages"][1]["validation"]["mean"] == 1773 / 2048
    assert overshoot["stages"][1]["observedTrain"]["mean"] > overshoot["stages"][0]["observedTrain"]["mean"]


def check_guards_and_cli():
    """Guard precedence, zero signs, JSON and unexpected-error propagation."""
    global mechanics_experiment
    _expect_fault(lambda: mechanics_experiment(dict(capacity=9, updates=0, corrupt=0, eta=True)), "NONFINITE")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=10**400, updates=0, corrupt=0, eta=0.25)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0, corrupt=0, eta=10**400)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0, corrupt=0, eta=float("nan"))), "NONFINITE")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0, corrupt=0, eta=-0.1)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0, corrupt=0, eta=2.01)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0.5, corrupt=0, eta=0.25)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=4, corrupt=0, eta=0.25)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(capacity=1, updates=0, corrupt=2, eta=0.25)), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment({}), "INVALID_INPUT")
    _expect_fault(lambda: mechanics_experiment(dict(DEFAULT_IV54, extra=0)), "INVALID_INPUT")
    _expect_fault(lambda: evaluate_generalization([10**400, 0.0, 0.0], 1, 0), "NONFINITE")
    # Derived coordinates are not clamped to eta's [0,2] editor domain.
    assert evaluate_generalization([3.0, 0.0, 0.0], 1, 0)["theta"][0] == 3.0
    huge = sys.float_info.max
    _expect_fault(lambda: evaluate_generalization([huge, huge, huge], 1, 0), "NONFINITE")
    class Object(dict):
        def __getitem__(self, key):
            raise AssertionError("custom hooks must not run")
    _expect_fault(lambda: mechanics_experiment(Object(DEFAULT_IV54)), "INVALID_INPUT")

    signed = mechanics_experiment(dict(capacity=0.0, updates=1.0, corrupt=-0.0, eta=-0.0))
    assert signed["raw"]["eta"].hex() == "-0x0.0p+0"
    frozen = signed["updates"][0]["coordinates"][1]
    assert frozen["delta"].hex() == "-0x0.0p+0"
    assert frozen["committed"].hex() == "0x0.0p+0"
    assert query_mechanics(dict(DEFAULT_IV54))["status"] == "defined"
    assert query_mechanics({})["code"] == "INVALID_INPUT"
    parsed = parse_query('{"capacity":1.0,"updates":0,"corrupt":0,"eta":-0.0}')
    assert parsed["eta"].hex() == "-0x0.0p+0"
    assert parse_query("-0").hex() == "-0x0.0p+0"
    for text in ('{"eta":0,"eta":1}', '{"nested":{"x":0,"x":1}}', 'NaN', 'Infinity', '-Infinity', '{'):
        try:
            parse_query(text)
        except (json.JSONDecodeError, QueryJSONError):
            pass
        else:
            raise AssertionError("Strict JSON parser accepted a forbidden form")

    # A query must not swallow an unforeseen backend/program failure.
    original = mechanics_experiment
    def unexpected(value):
        raise RuntimeError("sentinel unexpected backend fault")
    try:
        mechanics_experiment = unexpected
        try:
            query_mechanics(dict(DEFAULT_IV54))
        except RuntimeError as error:
            assert str(error) == "sentinel unexpected backend fault"
        else:
            raise AssertionError("Query swallowed an unexpected error")
    finally:
        mechanics_experiment = original


def check_stage_and_work_invariants():
    """Every saved stage, endpoint copy and actual-work count; no full-root claim."""
    for capacity in (0, 1):
        for corrupt in (0, 1):
            for count in range(4):
                for eta in (0.0, -0.0, 0.25, 2.0):
                    evidence = mechanics_experiment(dict(capacity=capacity, updates=count, corrupt=corrupt, eta=eta))
                    stages, transitions = evidence["stages"], evidence["updates"]
                    work = evidence["work"]
                    assert len(stages) == count + 1 and len(transitions) == count
                    assert work["stageCount"] == count + 1
                    assert work["forwardSampleEvaluations"] == 8 * (count + 1)
                    assert work["featureMaps"] == 8
                    assert work["gradientBatches"] == count + 1
                    assert work["gradientRowContributions"] == 4 * (count + 1)
                    assert work["optimizerBatches"] == count
                    assert work["usedForUpdateRows"] == 4 * count
                    assert work["storedCoordinateUpdateRecords"] == 3 * count
                    assert work["enabledCoordinateUpdates"] == (2 + capacity) * count
                    assert work["omissionMeans"] == 4 * (count + 1)
                    for index, stage in enumerate(stages):
                        endpoint = evaluate_generalization(stage["theta"], capacity, corrupt)
                        # JSON retains signed-zero spelling here; ordinary == does not.
                        actual = {key: value for key, value in stage.items() if key not in ("stage", "usedForUpdate")}
                        assert json.dumps(actual, allow_nan=False) == json.dumps(endpoint, allow_nan=False)
                        assert len(stage["samples"]) == 8
                        assert stage["usedForUpdate"] == int(index < count)
                        assert all(row["theta"] == stage["theta"] for row in stage["samples"])
                        if capacity == 0:
                            assert stage["theta"][1].hex() == "0x0.0p+0"
                        if index < count:
                            transition = transitions[index]
                            assert transition["before"] == stage["theta"]
                            assert transition["after"] == stages[index + 1]["theta"]
                            assert len(transition["coordinates"]) == 3
                    assert evidence["finalTheta"] == stages[-1]["theta"]
                    # Caller mutation cannot rewrite another saved state.
                    old = stages[0]["theta"][0]
                    evidence["finalTheta"][0] = 999.0
                    assert stages[0]["theta"][0] == old


def check_public_record():
    """Local root/count/copy checks; independent whole-root authority is separate."""
    for updates in range(4):
        record = derive_iv54(dict(DEFAULT_IV54, updates=updates))
        assert list(record) == ['status', 'outputs', 'steps', 'tensors', 'texts']
        assert list(record['outputs'])[:4] == ['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE', 'enabledParameters']
        assert len(record['steps']) == 42 + 35 * updates
        assert len(record['tensors']) == 18 + 14 * updates
        assert len(record['outputs']) == 251 + 159 * updates
        assert len(record['texts']) == 26
        assert all(list(step) == ['id', 'label', 'equation', 'explanation', 'inputs', 'outputs'] for step in record['steps'])
        assert all(list(tensor) == ['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision'] for tensor in record['tensors'])
        aliases = {f"{step['id']}_{key}": value for step in record['steps'] for key, value in step['outputs'].items()}
        assert list(record['outputs'])[32:] == list(aliases)
        for alias, value in aliases.items():
            assert record['outputs'][alias] == value
            if type(value) is float:
                assert record['outputs'][alias].hex() == value.hex()
        assert record['tensors'][2]['dtype'] == 'int32' and record['tensors'][2]['precision'] == 0
        for tensor in record['tensors']:
            cells = 1
            for dimension in tensor['shape']:
                assert 1 <= dimension <= 64
                cells *= dimension
            assert cells == len(tensor['values']) <= 4096
        final_theta = next(t for t in record['tensors'] if t['id'] == f'stage_{updates}_Theta')['values']
        final_before = final_theta[:]
        record['tensors'][-1]['values'][-1] = 999.0
        assert final_theta == final_before
    default = derive_iv54(dict(DEFAULT_IV54))
    assert default['outputs']['observedTrainHalfMSE'] == 21563669 / 268435456
    assert default['outputs']['validationHalfMSE'] == 16504709 / 536870912
    assert derive_iv54(None) == dict(status='unavailable', code='INVALID_INPUT', reason='state must be a plain object.')
    assert derive_iv54({}) == dict(status='unavailable', code='INVALID_INPUT', reason='state must have exactly capacity, updates, corrupt, eta as own fields.')
    signed = derive_iv54(dict(capacity=0, updates=1, corrupt=0, eta=-0.0))
    assert signed['outputs']['eta'].hex() == '-0x0.0p+0'
    assert signed['outputs']['update_1_coordinate_1_delta'].hex() == '-0x0.0p+0'
    assert signed['outputs']['update_1_coordinate_1_committed'].hex() == '0x0.0p+0'


def check_query_check_isolation():
    """Tripwire hooks: default/replacement/stdin/public queries call zero checks."""
    from contextlib import redirect_stdout
    from io import StringIO
    names = ['source_self_check', 'self_check', 'check_hand_anchors', 'check_guards_and_cli',
             'check_stage_and_work_invariants', 'check_public_record',
             'check_query_check_isolation', 'check_cli_boundary']
    saved = {name: globals()[name] for name in names}
    original_stdin, original_argv = sys.stdin, sys.argv
    def forbidden():
        raise AssertionError('An ordinary query called a check entry point')
    try:
        for name in names:
            globals()[name] = forbidden
        assert derive_iv54(dict(DEFAULT_IV54))['status'] == 'defined'
        for args in ([], [json.dumps(dict(DEFAULT_IV54))], ['-']):
            sys.stdin = StringIO(json.dumps(dict(DEFAULT_IV54)))
            output = StringIO()
            with redirect_stdout(output):
                sys.argv = ["iv54.py", *args]
                assert run() == 0
            assert list(json.loads(output.getvalue())) == ['status', 'outputs', 'steps', 'tensors', 'texts']
    finally:
        globals().update(saved)
        sys.stdin, sys.argv = original_stdin, original_argv


def check_cli_boundary():
    """Known parse failures stop at parsing; unforeseen semantic errors escape."""
    from contextlib import redirect_stdout, redirect_stderr
    from io import StringIO
    for text in ('{', '{"eta":0,"eta":1}', 'NaN'):
        output = StringIO()
        with redirect_stdout(output):
            assert main([text]) == 0
        assert json.loads(output.getvalue())['code'] == 'INVALID_INPUT'
    for text in ('{}', 'null', '{"capacity":1,"updates":0,"corrupt":0,"eta":1e400}'):
        output = StringIO()
        with redirect_stdout(output):
            assert main([text]) == 0
        assert json.loads(output.getvalue())['status'] == 'unavailable'
    output, errors = StringIO(), StringIO()
    with redirect_stdout(output), redirect_stderr(errors):
        assert main(['{}', '{}']) == 2
    assert not output.getvalue() and errors.getvalue()
    parsed = parse_query('{"capacity":1,"updates":0,"corrupt":0,"eta":-0}')
    assert derive_iv54(parsed)['outputs']['eta'].hex() == '-0x0.0p+0'
    original = globals()['mechanics_experiment']
    def unexpected(value):
        # Even a JSON-looking exception raised by semantics must propagate.
        raise json.JSONDecodeError('semantic sentinel', '', 0)
    try:
        globals()['mechanics_experiment'] = unexpected
        for call in (lambda: derive_iv54(dict(DEFAULT_IV54)), lambda: main([])):
            try:
                call()
            except json.JSONDecodeError as error:
                assert error.msg == 'semantic sentinel'
            else:
                raise AssertionError('Semantic exception was swallowed by the parse boundary')
    finally:
        globals()['mechanics_experiment'] = original


def source_self_check():
    """Six explicit parameterless terminal checks; never implicit query work."""
    check_hand_anchors()
    check_guards_and_cli()
    check_stage_and_work_invariants()
    check_public_record()
    check_query_check_isolation()
    check_cli_boundary()


self_check = source_self_check


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    if args == ['--self-check']:
        source_self_check()  # Outside both parsing and numerical query catches.
        print('IV54 canonical source self-checks completed.')
        return 0
    if len(args) > 1:
        print("Use no argument, one complete JSON object, '-' for stdin, or --self-check.", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV54)
    else:
        text = sys.stdin.read() if args[0] == '-' else args[0]
        try:
            value = parse_query(text)
        except (json.JSONDecodeError, QueryJSONError) as error:
            print(json.dumps(dict(status='unavailable', code='INVALID_INPUT', reason=str(error)), allow_nan=False))
            return 0
    result = derive_iv54(value)
    print(json.dumps(result, allow_nan=False))
    return 0


def run():
    """Stable zero-argument canonical CLI entry point."""
    return main()


if __name__ == '__main__':
    raise SystemExit(run())
