import { NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { transferState, transferTrace, transferData, evaluateTransfer, transferSGD, memorizeTransfer } from './transfer';

export const DEFAULT_IV55 = Object.freeze({ preUpdates: 2, updates: 1, scope: 0, eta: .5 });

export function deriveIV55(value: unknown): TextResult {
  try {
    const raw = transferState(value), trace = transferTrace(), tensors: TensorRecord[] = [];
    const fullMask = [1, 1, 1, 1], adaptMask = [1, raw.scope === 0 ? 1 : 0, raw.scope === 0 ? 1 : 0, 1];
    const trainableAdaptParameters = adaptMask.filter(enabled => enabled === 1).length;
    const texts: Record<string, string | string[]> = {
      trainingScope: 'A tiny neural regression readout maps two fixed ReLU features to two scalar outputs. W has four learned entries and no bias. Unlike IV52 text cross-entropy, the loss here measures squared numeric errors; neither hidden features nor a Transformer are trained.',
      shapePolicy: 'For one sample phi=[max(0,x),max(0,-x)]^T:[2,1], W:[2,2], prediction=W phi:[2,1]. Flat W order is 00,01,10,11. With feature rows F:[4,2], batch outputs are F W^T:[4,2]; the transpose explicitly converts column-vector mathematics to row samples.',
      dataPolicy: 'Eight authored nonzero inputs: training [-1,-0.5,0.5,1], held-out [-0.75,-0.25,0.25,0.75]. Features are computed once. PRE targets copy the features; ADAPT targets are T phi with T=[[1,0.5],[-0.5,1]], computed by two half-scalings and two additions. No random sample or unseen test set is implied.',
      preparationPolicy: 'PRE starts at four positive-zero weights and really performs preUpdates full-coordinate steps at fixed learning rate 0.5. Save every evaluated stage from zero through preUpdates. Prepared adaptation copies the final PRE weights exactly; fresh adaptation starts at four positive zeros.',
      adaptationPolicy: 'Both adaptation cohorts use the ADAPT training targets, the same requested updates, learning rate eta and scope. Scope zero enables all four entries; scope one enables only W00 and W11. Inputs, features and loss form stay the same while the target rule changes. Compare actual evaluated states, not fitted curves or ideal optima.',
      zeroPolicy: 'With preUpdates zero, no pretraining has occurred and prepared and fresh starts coincide. With updates zero, both adaptation starts are still evaluated but neither is updated. Eta zero, including negative zero, keeps every requested step and evaluation; multiplication and subtraction still take place.',
      objectivePolicy: 'For each sample compute both predictions, error_o=prediction_o-target_o, square_o=error_o*error_o, half_o=square_o/2, then sampleLoss=half_0+half_1. Each dataset mean adds its four saved sample losses from positive zero in row order and divides by four. This averages samples after summing the two output half-losses; it does not divide by eight.',
      gradientPolicy: 'For each W[o,i], sum the four training products error[o]*phi[i] from positive zero in row order, then divide by four. All four mathematical derivatives belong to the same saved W and objective. Validation never supplies gradients. Each cohort has a final diagnostic gradient with no additional update.',
      updatePolicy: 'Select effective_i=enabled_i?mathematical_i:+0. Compute delta=eta*effective and proposed=old-delta for all four coordinates; commit proposed for enabled entries and the exact old word for frozen entries. Publish all four together. Frozen means preserve the old value, including a nonzero value or negative zero; it never means reset to zero.',
      memorizerPolicy: 'The dictionary copies four training x keys and their eight ADAPT target scalars: twelve extra numeric slots, in addition to the four retained prepared weights. For every input compare all four keys, keeping the first match. Copy a matching target pair or, on a miss, that same sample\'s saved final-PRE predictions. Compute its losses independently. This constructed lookup is not another neural forward or an SGD-trained network.',
      evaluationPolicy: 'The four held-out inputs have different magnitudes on the same two feature rays. For either homogeneous matrix target and any fixed W, real-arithmetic validation mean equals half the training mean because their feature Gram matrices are 5I/32 and 5I/16. Both means are still computed independently; arbitrary represented arithmetic can round. This grid does not test new directions, nonlinear rules or a population.',
      transferLimits: 'A prepared start can help this adaptation experiment, but this is not a universal transfer benefit. The dictionary fits the four training pairs exactly while retaining unadapted prepared predictions at all four held-out inputs. Perfect training fit alone therefore does not guarantee even this limited held-out performance. These numbers cannot establish LLM cognition, safety or alignment.',
      computePolicy: 'Counts describe actual feature preparation, network evaluations, ordered loss and gradient arithmetic, stored-coordinate proposals and enabled commits. Each gradient batch uses four training rows, counted by gradientRowContributions, and performs sixteen coordinate-by-row multiplications, counted by gradientProducts. Final diagnostics count as gradient work but not optimizer steps. Dictionary comparisons and copies are separate. Counts are not measured seconds, bytes, throughput or hardware savings.',
      numericPolicy: 'Separate finite binary64 additions, subtractions, multiplications and divisions use round-to-nearest ties-to-even, with no fused multiply-add or reordered contraction. Fixed max and comparisons have explicit operands. Raw eta, copied values, products, sums, deltas and proposals retain zero signs; displayed rounding never feeds computation.',
      diagnosticPolicy: 'For eta=positive 0.5, centered differences with h=2^-12 have an exact arithmetic identity only at PRE stages0..preUpdates and prepared/fresh ADAPT stages0..min(1,updates), on enabled coordinates. The first fresh ADAPT state after a step needs the 2^-6 weight grid; the largest selected grid exponent is20. The objective is quadratic in W because features stay fixed. Later ADAPT states and arbitrary eta need complete rounding analysis; zero signs require their own word comparison.',
      provenance: 'Inputs and both target rules are authored examples. Each calculation starts from declared positive-zero weights, actually prepares the PRE state through its requested updates, and copies that state for adaptation. The dictionary is explicitly constructed from training labels; no historical pretrained checkpoint or measured training run is supplied.',
      rawFields: ['preUpdates', 'updates', 'scope', 'eta'],
      parameterKeys: ['W00', 'W01', 'W10', 'W11'],
      cohortKeys: ['pre', 'adapt', 'fresh'],
      cohortLabels: ['Pretraining from zero', raw.preUpdates === 0 ? 'Prepared start: no pretraining steps' : 'Adaptation from actual pretraining', 'Adaptation from fresh zero weights'],
      taskKeys: ['PRE', 'ADAPT'],
      dataFields: ['x', 'phiPlus', 'phiMinus', 'preTarget0', 'preTarget1', 'adaptTarget0', 'adaptTarget1'],
      sampleKeys: ['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
      forwardFields: ['product00', 'product01', 'product10', 'product11', 'prediction0', 'prediction1'],
      lossFields: ['target0', 'target1', 'error0', 'error1', 'square0', 'square1', 'half0', 'half1', 'sampleLoss'],
      datasetKeys: ['training', 'validation'],
      reductionFields: ['loss', 'oldSum', 'sum'],
      gradientRowFields: ['error', 'feature', 'contribution', 'oldSum', 'sum'],
      updateFields: ['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
      stageFields: ['trainHalfMSE', 'validationHalfMSE', 'diagnosticOnly', 'hasNextUpdate'],
      dictionaryFields: ['x', 'adaptTarget0', 'adaptTarget1'],
      comparisonFields: ['x', 'keyX', 'equal', 'oldMatch', 'match'],
      selectionFields: ['match', 'sourceKind', 'sourceSample', 'sourceIndex0', 'sourceIndex1', 'source0', 'source1', 'prediction0', 'prediction1'],
      predictionSources: ['dictionary target pair', 'same-sample saved prepared prediction pair'],
      integerValuePolicy: 'Mixed float64 tables retain integer values at Update.enabled, Stats.diagnosticOnly/hasNextUpdate, Comparisons.equal/oldMatch/match, and Selections.match/sourceKind/sourceSample/sourceIndex0/sourceIndex1. Masks and matches have int32 dtype and precision zero. These integer selectors and indices are not rounded floating measurements.',
    };
    trace.add('setup', 'Set up a small transfer experiment with two output numbers', 'W:[2,2]; phi:[2,1]; prediction=W phi:[2,1]; PRE eta=0.5; ADAPT eta=eta; scope0:4 enabled, scope1:2 enabled',
      'Pretraining first learns one numeric target rule. Fine-tuning then changes the desired outputs and updates either all readout entries or just the diagonal. A fresh run supplies a comparison with the same adaptation data and optimizer. These are fixed features with a learned readout, not language-model token probabilities.',
      { ...raw }, { storedParameters: 4, trainableAdaptParameters, fixedFeatures: 2, outputsPerSample: 2, trainSamples: 4, validationSamples: 4, preEta: .5 });
    const data = transferData(trace, 'data');
    const enabledMask = tensor('AdaptMask', [2, 2], ['Output', 'Feature'], adaptMask, 'Actual scope-dependent ADAPT selectors in row-major W order; PRE always enables all four coordinates.');
    enabledMask.dtype = 'int32'; enabledMask.precision = 0;
    tensors.push(tensor('Data', [8, 7], ['Sample', 'DataField'], data.flat(), 'Actual once-prepared authored inputs, features and both target pairs in texts.dataFields order; first four training, last four validation.'), enabledMask);
    let stageCount = 0, forwardSampleEvaluations = 0, forwardProducts = 0, forwardSums = 0;
    let gradientBatches = 0, gradientContractions = 0, gradientRowContributions = 0, gradientProducts = 0;
    let optimizerBatches = 0, usedForUpdateRows = 0, storedCoordinateUpdateRecords = 0, enabledCoordinateUpdates = 0;
    function run(cohort: number, key: string, task: number, requestedUpdates: number, eta: number, initial: number[], mask: number[]) {
      let weights = [...initial];
      trace.add(`${key}_initial`, cohort === 1 ? 'Copy the actual prepared readout into adaptation' : 'Start this cohort from positive-zero weights', 'weights=[sourceWeight0,sourceWeight1,sourceWeight2,sourceWeight3]; enabled=mask',
        cohort === 1 ? 'These source weights are the genuinely evaluated final PRE weights. Copy every value exactly before any adaptation. The two target columns now change to ADAPT while inputs, fixed features and the squared-error loss form stay the same.' : 'All four source weights are positive zero. PRE will learn the feature-copy task; the fresh comparison learns ADAPT directly. Neither start uses hand-set pretrained weights.',
        { cohort, task, requestedUpdates, eta, sourceWeight0: initial[0], sourceWeight1: initial[1], sourceWeight2: initial[2], sourceWeight3: initial[3], mask0: mask[0], mask1: mask[1], mask2: mask[2], mask3: mask[3] },
        { weight0: weights[0], weight1: weights[1], weight2: weights[2], weight3: weights[3], enabled0: mask[0], enabled1: mask[1], enabled2: mask[2], enabled3: mask[3] });
      tensors.push(tensor(`${key}_InitialWeights`, [2, 2], ['Output', 'Feature'], weights, 'Actual cohort initialization: PRE/fresh copy authored positive zeros; prepared ADAPT copies the saved final-PRE weight words.'));
      const stageMetrics: number[] = [], stageWeights: number[] = [];
      let first: ReturnType<typeof evaluateTransfer> | undefined, final: ReturnType<typeof evaluateTransfer> | undefined;
      for (let stage = 0; stage <= requestedUpdates; stage++) {
        const prefix = `${key}_stage_${stage}`, evaluated = evaluateTransfer(weights, data, task, mask, trace, prefix);
        if (stage === 0) first = evaluated; final = evaluated;
        stageCount++; forwardSampleEvaluations += evaluated.predictions.length / 2;
        forwardProducts += (evaluated.predictions.length / 2) * 4; forwardSums += evaluated.predictions.length;
        gradientBatches++; gradientContractions += evaluated.mathematicalGradient.length;
        gradientRowContributions += data.slice(0, 4).length; gradientProducts += evaluated.mathematicalGradient.length * 4;
        const diagnosticOnly = Number(stage === requestedUpdates), hasNextUpdate = Number(stage < requestedUpdates);
        const stats = [evaluated.trainHalfMSE, evaluated.validationHalfMSE, diagnosticOnly, hasNextUpdate];
        stageMetrics.push(evaluated.trainHalfMSE, evaluated.validationHalfMSE); stageWeights.push(...evaluated.weights);
        tensors.push(...evaluated.tensors, tensor(`${prefix}_Stats`, [4], ['StageField'], stats, 'Actual training mean,validation mean,diagnosticOnly,hasNextUpdate in texts.stageFields order; last two positions are integer VALUE selectors.'));
        trace.add(`${prefix}_stats`, 'Save this evaluated state and whether an update follows', 'diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses belong to this same saved W',
          'Stage zero is evaluated before any step. Each later point follows a real simultaneous update and a fresh eight-sample evaluation. At the final requested stage, retain all four gradients for inspection but perform no additional optimizer step. Only actual evaluated points appear in the trajectory.',
          { cohort, task, stage, requestedUpdates, weight0: evaluated.weights[0], weight1: evaluated.weights[1], weight2: evaluated.weights[2], weight3: evaluated.weights[3], trainHalfMSE: evaluated.trainHalfMSE, validationHalfMSE: evaluated.validationHalfMSE },
          { trainHalfMSE: evaluated.trainHalfMSE, validationHalfMSE: evaluated.validationHalfMSE, diagnosticOnly, hasNextUpdate });
        if (stage < requestedUpdates) {
          const updated = transferSGD(evaluated.weights, evaluated.mathematicalGradient, evaluated.effectiveGradient, evaluated.mask, eta, trace, `${key}_update_${stage + 1}`);
          weights = updated.weights; tensors.push(...updated.tensors); optimizerBatches++;
          usedForUpdateRows += 4; storedCoordinateUpdateRecords += updated.weights.length;
          enabledCoordinateUpdates += evaluated.mask.filter(enabled => enabled === 1).length;
        }
      }
      if (!first || !final) throw new Error('The validated cohort loop must evaluate stage zero.');
      const count = stageMetrics.length / 2;
      tensors.push(
        tensor(`${key}_StageMetrics`, [count, 2], ['Stage', 'Dataset'], stageMetrics, 'Only actual cohort stages zero through its requested update count; training then independently computed validation mean.'),
        tensor(`${key}_StageWeights`, [count, 4], ['Stage', 'Coordinate'], stageWeights, 'Only actual evaluated cohort weights in row-major 00,01,10,11 order; final weights have a real final evaluation.'),
      );
      return { first, final, count };
    }
    const pre = run(0, 'pre', 0, raw.preUpdates, .5, [0, 0, 0, 0], fullMask);
    const adapt = run(1, 'adapt', 1, raw.updates, raw.eta, pre.final.weights, adaptMask);
    const fresh = run(2, 'fresh', 1, raw.updates, raw.eta, [0, 0, 0, 0], adaptMask);
    const memorizer = memorizeTransfer(data, pre.final.predictions, trace, 'memorizer'); tensors.push(...memorizer.tensors);
    const measuredLossSamples = forwardSampleEvaluations + memorizer.predictions.length / 2;
    const work = {
      featureMaps: data.length, featureNegations: data.length, featureMaxSelections: 2 * data.length,
      preTargetCopies: 2 * data.length, adaptTargetScalings: 2 * data.length, adaptTargetAdditions: 2 * data.length,
      preparedWeightCopies: pre.final.weights.length, pretrainingStages: pre.count, preparedAdaptStages: adapt.count, freshAdaptStages: fresh.count,
      stageCount, forwardSampleEvaluations, forwardProducts, forwardSums, gradientBatches, gradientContractions, gradientRowContributions, gradientProducts,
      optimizerBatches, usedForUpdateRows, storedCoordinateUpdateRecords, enabledCoordinateUpdates, finalDiagnosticBatches: 3,
      lossSampleEvaluations: measuredLossSamples, lossComponentErrors: 2 * measuredLossSamples, lossSquares: 2 * measuredLossSamples, lossHalfDivisions: 2 * measuredLossSamples,
      lossOutputSums: measuredLossSamples, orderedLossAdditions: measuredLossSamples, datasetMeanDivisions: 2 * (stageCount + 1),
      memorizerComparisons: data.length * 4, memorizerSelections: memorizer.predictions.length / 2,
      memorizerMatches: memorizer.matches.filter(match => match !== -1).length, memorizerMisses: memorizer.matches.filter(match => match === -1).length,
      dictionaryExtraSlots: 4 * 3, retainedPreparedWeights: pre.final.weights.length, memorizerForwardEvaluations: 0, memorizerGradientBatches: 0, memorizerOptimizerBatches: 0,
    };
    trace.add('finish', 'Compare the final adaptation results and the lookup counterexample', 'report actual final losses and completed work; final diagnostics add no optimizer steps; dictionary comparisons add no neural forwards',
      'Prepared and fresh losses measure the same ADAPT rule after the same number of adaptation steps. The dictionary can obtain zero training error by copying labels while keeping unadapted predictions on held-out misses. Counts describe this small algorithm, not elapsed time, memory bytes or a general benefit of pretraining.',
      { preUpdates: raw.preUpdates, updates: raw.updates, scope: raw.scope, eta: raw.eta, trainableAdaptParameters,
        fineTunedValidationLoss: adapt.final.validationHalfMSE, freshValidationLoss: fresh.final.validationHalfMSE, memorizerValidationLoss: memorizer.validationHalfMSE,
        fineTunedTrainLoss: adapt.final.trainHalfMSE, freshTrainLoss: fresh.final.trainHalfMSE, memorizerTrainLoss: memorizer.trainHalfMSE, ...work },
      { fineTunedValidationLoss: adapt.final.validationHalfMSE, freshValidationLoss: fresh.final.validationHalfMSE, memorizerValidationLoss: memorizer.validationHalfMSE,
        fineTunedTrainLoss: adapt.final.trainHalfMSE, freshTrainLoss: fresh.final.trainHalfMSE, memorizerTrainLoss: memorizer.trainHalfMSE, ...work });
    const outputs: Record<string, number> = {
      fineTunedValidationLoss: adapt.final.validationHalfMSE, freshValidationLoss: fresh.final.validationHalfMSE, memorizerValidationLoss: memorizer.validationHalfMSE, trainableAdaptParameters,
      preUpdates: raw.preUpdates, updates: raw.updates, scope: raw.scope, eta: raw.eta,
      storedParameters: 4, fixedFeatures: 2, outputsPerSample: 2, trainSamples: 4, validationSamples: 4, preEta: .5,
      pretrainingTrainLoss: pre.final.trainHalfMSE, pretrainingValidationLoss: pre.final.validationHalfMSE,
      preparedInitialTrainLoss: adapt.first.trainHalfMSE, preparedInitialValidationLoss: adapt.first.validationHalfMSE,
      freshInitialTrainLoss: fresh.first.trainHalfMSE, freshInitialValidationLoss: fresh.first.validationHalfMSE,
      fineTunedTrainLoss: adapt.final.trainHalfMSE, freshTrainLoss: fresh.final.trainHalfMSE, memorizerTrainLoss: memorizer.trainHalfMSE,
      preWeight0: pre.final.weights[0], preWeight1: pre.final.weights[1], preWeight2: pre.final.weights[2], preWeight3: pre.final.weights[3],
      fineWeight0: adapt.final.weights[0], fineWeight1: adapt.final.weights[1], fineWeight2: adapt.final.weights[2], fineWeight3: adapt.final.weights[3],
      freshWeight0: fresh.final.weights[0], freshWeight1: fresh.final.weights[1], freshWeight2: fresh.final.weights[2], freshWeight3: fresh.final.weights[3],
      ...work, frames: trace.steps.length, tensorCount: tensors.length,
    };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV55 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
