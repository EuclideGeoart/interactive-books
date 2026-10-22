import { NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { generalizationState, generalizationTrace, generalizationData, evaluateGeneralization, generalizationSGD } from './generalization';

export const DEFAULT_IV54 = Object.freeze({ capacity: 1, updates: 2, corrupt: 0, eta: .25 });

export function deriveIV54(value: unknown): TextResult {
  try {
    const raw = generalizationState(value), trace = generalizationTrace(), tensors: TensorRecord[] = [];
    const enabledParameters = raw.capacity === 1 ? 3 : 2, mask = [1, raw.capacity === 1 ? 1 : 0, 1];
    const texts: Record<string, string | string[]> = {
      trainingScope: 'A smaller scalar regression network with two fixed ReLU features and three stored readout coordinates. All actual stages0..updates are evaluated; the final gradient is diagnostic. This is not full Transformer or LLM training.',
      dataPolicy: 'Authored nonzero training x=[-1,-0.5,0.5,1] and distinct validation x=[-0.75,-0.25,0.25,0.75]. Clean truth is abs(x). Corrupt1 replaces only the first observed training target1 with1.5. Validation remains clean and never supplies gradients.',
      capacityPolicy: 'Capacity0 enables aPlus,b and freezes aMinus at positive zero; capacity1 enables all three. Both fixed features, both forward products and all three mathematical gradients are computed in either capacity. This is representational capacity, not a hardware speed claim.',
      objectivePolicy: 'Prediction=(aPlus*phiPlus+aMinus*phiMinus)+b. Each loss computes error=prediction-target, square=error*error, half=square/2. Each four-point mean accumulates those half-losses from floating positive zero in sample order, then divides by4. Observed and clean training losses are computed separately even when equal.',
      gradientPolicy: 'All three mathematical derivatives use only the current observed training errors. Feature coordinates sum feature*error in row order and divide by4; bias sums errors directly and divides by4. The derivative concerns the underlying real quadratic at represented theta, not rounding discontinuities. Effective gradients use a conditional selector with frozen positive zero.',
      updatePolicy: 'Each coordinate computes delta=eta*effective, proposed=old-delta, committed=enabled?proposed:positiveZero. All three proposals use the same old theta and gradient, then commit together. Eta0 still performs every requested transition. Every following stage genuinely reevaluates all eight samples, including final theta.',
      evaluationPolicy: 'The four omission means each sum the other three saved validation half-losses from positive zero in original index order, then divide by3. No retraining, resplit or extra prediction occurs. Their actual minimum/maximum are descriptive membership sensitivity, not a confidence interval or population error bound.',
      computePolicy: 'Work counts report actual feature maps, evaluated samples, gradient batches including the final diagnostic, row contributions, optimizer batches, stored/enabled coordinate updates and omission means. They are algorithmic counts, not FLOPs, timing, throughput, benchmarks or a scaling law.',
      numericPolicy: 'Separate binary64 round-to-nearest ties-to-even +,-,*,/ with gradual underflow and no fused multiply-add; fixed-input max/abs and explicit comparisons. All inputs and intermediates are finite-checked. Arbitrary valid eta can round or underflow; signed zero is preserved, including raw eta and delta/proposal records.',
      diagnosticPolicy: 'A centered gradient comparison with h=2^-12 has an exact arithmetic proof only for eta1/4 or2, stages0..3, either capacity or corruption choice, and enabled coordinates. The observed-training objective is quadratic. The proof covers distinct endpoints and every operation; signed-zero words need separate treatment. It does not extend to arbitrary learning rates.',
      scientificLimits: 'The grid is authored, not random, IID or population-representative; there is no unseen test set. More capacity or updates need not improve validation. A corrupted first step can accidentally lower this validation mean: noisy6969/131072 versus clean8381/131072. Repeated selection can overfit this same validation set. This toy cannot establish universal LLM scaling or frontier performance.',
      provenance: 'Authored toy inputs, clean abs(x) labels, one explicit optional wrong observed training label, positive-zero initialization and future live deterministic computation. Source authorship is not a claim that training or a historical measurement has already run.',
      rawFields: ['capacity', 'updates', 'corrupt', 'eta'],
      parameterKeys: ['aPlus', 'aMinus', 'b'],
      dataFields: ['x', 'phiPlus', 'phiMinus', 'cleanTarget', 'observedTarget'],
      sampleKeys: ['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
      forwardFields: ['productPlus', 'productMinus', 'featureSum', 'prediction'],
      trainLossFields: ['observedTarget', 'observedError', 'observedSquare', 'observedHalf', 'cleanTarget', 'cleanError', 'cleanSquare', 'cleanHalf'],
      validationLossFields: ['cleanTarget', 'cleanError', 'cleanSquare', 'cleanHalf'],
      objectiveKeys: ['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE'],
      gradientRowFields: ['contribution', 'sum'],
      omissionRowFields: ['includedIndex', 'loss', 'sum'],
      rangeFields: ['value', 'oldMinimum', 'oldMaximum', 'lower', 'higher', 'minimum', 'maximum'],
      endpointKeys: ['minimum', 'maximum'],
      updateFields: ['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
      stageFields: ['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE', 'omissionMinimum', 'omissionMaximum', 'diagnosticOnly', 'hasNextUpdate'],
    };
    trace.add('setup', 'Declare the bounded training and validation experiment', 'capacity0:2 enabled; capacity1:3 enabled; always3 stored; train4; validation4; fixedFeatures2',
      'Every raw finite-number check precedes every finite domain check, including controls inactive at zero updates. This smaller regression readout bridges from IV52 without claiming full model training.',
      { ...raw }, { storedParameters: 3, enabledParameters, trainSamples: 4, validationSamples: 4, fixedFeatures: 2 });
    const data = generalizationData(raw.corrupt, trace, 'data');
    let theta = [0, 0, 0];
    trace.add('initial', 'Initialize all stored coordinates at positive zero', 'theta=[+0,+0,+0]; mask=[1,capacity==1?1:0,1]',
      'Every raw edit starts this experiment again from these initial coordinates. Inspection does not warm-start or change its numerical record.',
      { capacity: raw.capacity, positiveZero: 0 }, { theta0: theta[0], theta1: theta[1], theta2: theta[2], mask0: mask[0], mask1: mask[1], mask2: mask[2] });
    const enabledMask = tensor('EnabledMask', [3], ['Coordinate'], mask, 'Authored capacity-dependent integer selectors in aPlus,aMinus,b order; never feature or gradient multipliers.');
    enabledMask.dtype = 'int32'; enabledMask.precision = 0;
    tensors.push(
      tensor('Data', [8, 5], ['Sample', 'DataField'], data.flat(), 'Actual once-computed authored data in texts.sampleKeys and texts.dataFields order; first four train, last four held-out validation; clean labels are abs(x).'),
      tensor('InitialTheta', [3], ['Coordinate'], theta, 'Authored floating positive-zero readout initialization in aPlus,aMinus,b order.'), enabledMask,
    );
    const stageMetrics: number[] = [], stageTheta: number[] = [];
    let forwardSampleEvaluations = 0, gradientBatches = 0, gradientRowContributions = 0, gradientContractions = 0;
    let optimizerBatches = 0, usedForUpdateRows = 0, storedCoordinateUpdateRecords = 0, enabledCoordinateUpdates = 0, omissionMeans = 0, rangeComparisons = 0;
    let finalEvaluation: ReturnType<typeof evaluateGeneralization> | undefined;
    for (let stage = 0; stage <= raw.updates; stage++) {
      const prefix = `stage_${stage}`, evaluated = evaluateGeneralization(theta, data, raw.capacity, trace, prefix);
      finalEvaluation = evaluated;
      forwardSampleEvaluations += evaluated.predictions.length; gradientBatches++;
      gradientRowContributions += data.slice(0, 4).length; gradientContractions += evaluated.mathematicalGradient.length;
      omissionMeans += evaluated.omissionMeans.length; rangeComparisons += 2 * (evaluated.omissionMeans.length - 1);
      const diagnosticOnly = Number(stage === raw.updates), hasNextUpdate = Number(stage < raw.updates);
      const stats = [evaluated.observedTrainHalfMSE, evaluated.cleanTrainHalfMSE, evaluated.validationHalfMSE, ...evaluated.omissionRange, diagnosticOnly, hasNextUpdate];
      stageMetrics.push(...stats.slice(0, 3)); stageTheta.push(...evaluated.theta);
      tensors.push(...evaluated.tensors, tensor(`${prefix}_Stats`, [7], ['StageField'], stats, 'Actual same-theta stage metrics and diagnostic/update selectors in texts.stageFields order.'));
      trace.add(`${prefix}_stats`, 'Retain the evaluated stage and its actual update boundary', 'all metrics belong to theta_stage; diagnosticOnly=(stage==updates); hasNextUpdate=(stage<updates)',
        'The final stage is an actual final-theta evaluation, with all three diagnostic gradients and no additional SGD update.',
        { stage, updates: raw.updates, theta0: evaluated.theta[0], theta1: evaluated.theta[1], theta2: evaluated.theta[2] },
        { observedTrainHalfMSE: evaluated.observedTrainHalfMSE, cleanTrainHalfMSE: evaluated.cleanTrainHalfMSE, validationHalfMSE: evaluated.validationHalfMSE,
          omissionMinimum: evaluated.omissionRange[0], omissionMaximum: evaluated.omissionRange[1], diagnosticOnly, hasNextUpdate });
      if (stage < raw.updates) {
        const updated = generalizationSGD(evaluated.theta, evaluated.mathematicalGradient, evaluated.effectiveGradient, raw.capacity, raw.eta, trace, `update_${stage + 1}`);
        theta = updated.theta; tensors.push(...updated.tensors); optimizerBatches++;
        usedForUpdateRows += data.slice(0, 4).length; storedCoordinateUpdateRecords += updated.theta.length;
        enabledCoordinateUpdates += evaluated.mask.filter(enabled => enabled === 1).length;
      }
    }
    if (!finalEvaluation) throw new Error('The validated stage loop must evaluate stage zero.');
    const stageCount = stageMetrics.length / 3;
    tensors.push(
      tensor('StageMetrics', [stageCount, 3], ['Stage', 'Objective'], stageMetrics, 'Only actual evaluated stages0..updates in texts.objectiveKeys order; no padded, interpolated, fitted or analytic-optimum points.'),
      tensor('StageTheta', [stageCount, 3], ['Stage', 'Coordinate'], stageTheta, 'Only actual same-stage readout coordinates in aPlus,aMinus,b order, including genuinely evaluated final theta.'),
    );
    trace.add('finish', 'Report actual work and final evaluated state', 'stageCount=actual evaluated stages; optimizerBatches=actual completed transitions; finalStage=stageCount-1',
      'Feature maps are computed once. Final diagnostic contractions count as gradient work but not optimizer work; all three stored-coordinate proposals count even when one is frozen.',
      { requestedUpdates: raw.updates, enabledParameters, storedParameters: 3 },
      { featureMaps: data.length, stageCount, forwardSampleEvaluations, gradientBatches, gradientRowContributions, gradientContractions, optimizerBatches, usedForUpdateRows,
        storedCoordinateUpdateRecords, enabledCoordinateUpdates, omissionMeans, rangeComparisons, finalStage: stageCount - 1 });
    const outputs: Record<string, number> = {
      observedTrainHalfMSE: finalEvaluation.observedTrainHalfMSE, cleanTrainHalfMSE: finalEvaluation.cleanTrainHalfMSE, validationHalfMSE: finalEvaluation.validationHalfMSE, enabledParameters,
      capacity: raw.capacity, updates: raw.updates, corrupt: raw.corrupt, eta: raw.eta,
      storedParameters: 3, fixedFeatures: 2, trainSamples: 4, validationSamples: 4,
      featureMaps: data.length, stageCount, forwardSampleEvaluations, gradientBatches, gradientRowContributions, gradientContractions, optimizerBatches, usedForUpdateRows,
      storedCoordinateUpdateRecords, enabledCoordinateUpdates, omissionMeans, rangeComparisons, finalStage: stageCount - 1,
      finalTheta0: finalEvaluation.theta[0], finalTheta1: finalEvaluation.theta[1], finalTheta2: finalEvaluation.theta[2],
      omissionMinimum: finalEvaluation.omissionRange[0], omissionMaximum: finalEvaluation.omissionRange[1], frames: trace.steps.length, tensorCount: tensors.length,
    };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV54 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
