import { finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { transferTrace, transferData, evaluateTransfer, transferSGD, type TransferEvaluation } from './transfer';
import { loraState, evaluateLora, loraSGD, type LoraEvaluation } from './lora';

export const DEFAULT_IV56 = Object.freeze({ rank: 1, alpha: 1, initialization: 0, updates: 1, eta: .5 });

export function deriveIV56(value: unknown): TextResult {
  try {
    const raw = loraState(value), trace = transferTrace(), tensors: TensorRecord[] = [];
    const { rank, alpha, initialization, updates, eta } = raw;
    const scale = finite(alpha / rank, 'LoRA scale'), adapterTrainableParameters = 4 * rank, fullMask = [1, 1, 1, 1];
    const texts: Record<string, string | string[]> = {
      trainingScope: 'A fixed two-feature neural regression readout predicts two numbers. First train all four readout coordinates on PRE, then freeze that actual prepared base and train only two adapter factors on ADAPT. There is no bias, token probability, Transformer or historical pretrained checkpoint.',
      shapePolicy: 'For one sample phi=[max(0,x),max(0,-x)]^T:[2,1]. W0:[2,2], A:[r,2], B:[2,r], BA:[2,2], scale=alpha/r and W_eff=W0+scale*BA:[2,2]. Prediction=W_eff phi:[2,1]. Batch feature rows F:[4,2] require F W_eff^T:[4,2]. AB has shape[r,r] and is a different multiplication.',
      dataPolicy: 'Prepare the accepted IV55 data once: training inputs [-1,-0.5,0.5,1] and held-out inputs [-0.75,-0.25,0.25,0.75]. PRE copies the two ReLU features; ADAPT targets T phi with T=[[1,0.5],[-0.5,1]]. All eight features and both target pairs are saved; validation never supplies a gradient.',
      preparationPolicy: 'Start PRE at four floating positive-zero weights, evaluate stages0,1,2, and actually perform two full-coordinate simultaneous updates at eta=0.5 using the unchanged IV55 helpers. Copy its final evaluated weights into W0. No discarded full IV55 experiment, fresh adaptation cohort or lookup is computed here.',
      initializationPolicy: initialization === 0 ? 'Initialization zero copies the first r identity rows into A and positive zeros into B. Initial BA is zero and G_A is zero, but the actual identity-row A lets B receive nonzero gradients. This deterministic direction choice is not a random initialization.' : 'Initialization one copies positive zeros into BOTH A and B. The actual chain rule then gives both factor gradients zero despite a nonzero readout gradient. Every requested operation is still performed: this is a real stalled branch, not a fabricated curve.',
      materializationPolicy: 'For each effective coordinate in row-major order, multiply B[o,k]*A[k,i] separately and add in increasing k from floating positive zero. Scale the completed sum, then add the frozen base entry. Only then call the actual ADAPT readout helper. W0 phi+scale*B(A phi) is not substituted because its rounding order differs.',
      objectivePolicy: 'Each sample saves two predictions, errors=prediction-target, separate error squares, each square divided by two, and the sum of those two half-losses. Each dataset adds its four saved sample losses in order from positive zero and divides by four. The denominator counts samples, not eight scalar outputs; both dataset means are computed independently.',
      gradientPolicy: 'The accepted readout helper computes every G_W[o,i] by four ordered training error*feature products, a reduction from positive zero, and division by four. G_A=scale*(B^T G_W) and G_B=scale*(G_W A^T) each use two separate products, an ordered reduction from positive zero, and scaling AFTER the contraction. All use the SAME OLD A, B, materialized W_eff and saved errors. They are derivatives of the underlying real expression at stored words, not derivatives of the rounding map.',
      updatePolicy: 'For every A coordinate then every B coordinate, compute delta=eta*gradient and proposed=old-delta using one coherent old evaluation. Publish the two complete proposals simultaneously. W0 is never proposed. Stages0..updates are all evaluated; final gradients are diagnostic only. Eta positive or negative zero still performs all multiplications, subtractions, commits and evaluations.',
      rankPolicy: 'structuralRankBound=r bounds the exact-real factorized expression scale*BA at the stored factor values. Separately rounded materialized entries can have a different exact algebraic rank. No numerical rank, SVD, tolerance or floating determinant certificate is reported.',
      rankCounterexample: 'Separate arithmetic limit, not a trajectory point: epsilon=2^-27, A=[1,1+epsilon], B=A^T and scale1 have exact-real rank1. Rounded BA stores bottom-right 1+2epsilon after losing epsilon squared. The exact determinant of those stored entries is -2^-54, while a naive rounded two-product determinant is positive zero. Neither a factor count nor that floating zero certifies rounded-matrix rank.',
      parameterPolicy: 'Full fine-tuning trains four readout coordinates. The adapter trains 4r: rank1 has four, EQUAL to full fine-tuning; rank2 has eight, MORE. Four frozen base coordinates remain stored, giving 4+4r base-and-factor coordinates before materialized matrices, gradients, optimizer records and trace storage. This toy demonstrates no trainable-count saving.',
      analyticalCounts: 'Separate analytical example only: a 4096 by 4096 readout has 16777216 full trainables; rank8 factors have 65536, a ratio of256. The frozen base still exists. These scalar counts are not measured bytes, memory, elapsed time, speed, quality or hardware evidence.',
      scalePolicy: 'Changing rank with alpha fixed changes scale=alpha/r as well as available directions. With identity-row A and zero B, the first effective step contains scale squared. Rank2/alpha2 has scale1 and matches the first full IV55 adaptation step; rank2/alpha1 has scale0.5 and one quarter of that effective step. Rank1 initially changes only its selected feature column. These finite-step outcomes are not a universal rank-quality ordering.',
      evaluationPolicy: 'Held-out inputs change magnitude on the same two feature rays. In exact real arithmetic their feature Gram matrix is half the training one, so held-out loss is half training loss for any fixed readout and these targets. Both means are still evaluated independently in binary64. This grid does not test new directions, nonlinear rules or population generalization.',
      numericPolicy: 'Every numeric primitive is a separate finite binary64 operation with round-to-nearest ties-to-even; no fused multiply-add or reordered contraction. Constants, accumulator zeros, data, factor and base copies, products, sums, scales and proposals preserve floating words including negative zero. Display precision never feeds computation.',
      diagnosticPolicy: 'A prior zero centered-difference budget is scoped ONLY to initial adapter stage0, initialization0, eta=positive0.5, h=2^-12, rank1/alpha1 or rank2/alpha1 or2, after whole central and complete endpoint binding. Every A and B coordinate participates. Initial A endpoint factor words differ while losses coincide because B stays zero; B endpoint losses differ. Rank1/alpha2, both-zero, other eta and later stages receive no exact finite-difference verdict here.',
      computePolicy: 'Work fields count this source algorithm: once-only data preparation, actual readout evaluations and ordered losses, readout and factor-gradient contractions, materialization and simultaneous coordinate proposals. Final diagnostics add arithmetic but no optimizer steps. scaleDivisions includes the wrapper coefficient and one coefficient per adapter evaluation. These counts do not measure runtime or storage bytes.',
      provenance: 'Self-authored fixed inputs and target rules; actual two-step PRE from positive zeros using readonly IV55 mechanisms; exact final-PRE base copies; deterministic identity-row or both-zero factors; all ADAPT points result from actual saved proposals and complete evaluations. No hand-derived expected fraction is an implementation input.',
      rawFields: ['rank', 'alpha', 'initialization', 'updates', 'eta'],
      parameterKeys: ['W00', 'W01', 'W10', 'W11'],
      cohortKeys: ['pre', 'adapt'],
      cohortLabels: ['Actual pretraining from zero', 'Adapter on the actual frozen PRE2 base'],
      taskKeys: ['PRE', 'ADAPT'],
      factorKeys: ['A', 'B'],
      initializationLabels: ['Identity rows in A; positive-zero B', 'Both factors positive zero: stalled'],
      dataFields: ['x', 'phiPlus', 'phiMinus', 'preTarget0', 'preTarget1', 'adaptTarget0', 'adaptTarget1'],
      sampleKeys: ['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
      forwardFields: ['product00', 'product01', 'product10', 'product11', 'prediction0', 'prediction1'],
      lossFields: ['target0', 'target1', 'error0', 'error1', 'square0', 'square1', 'half0', 'half1', 'sampleLoss'],
      datasetKeys: ['training', 'validation'],
      reductionFields: ['loss', 'oldSum', 'sum'],
      gradientRowFields: ['error', 'feature', 'contribution', 'oldSum', 'sum'],
      preUpdateFields: ['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
      contractionFields: ['product', 'oldSum', 'sum'],
      factorUpdateFields: ['old', 'gradient', 'delta', 'proposed', 'committed'],
      stageFields: ['trainHalfMSE', 'validationHalfMSE', 'diagnosticOnly', 'hasNextUpdate'],
      integerValuePolicy: 'All masks are int32 with precision0. Mixed float tables use integer VALUE roles only for pre Update.enabled and every Stats.diagnosticOnly/hasNextUpdate. Rank, alpha, initialization, requested-update counts, indices, dimensions and work counts are VALUE roles; eta, scale, losses, data, arithmetic constants and all copied factor/base words are WORD roles. Pure floating tables retain every zero sign.',
    };
    trace.add('setup', 'Freeze an actual prepared readout and learn additive factors', 'W_eff=W0+(alpha/r)*BA; A:[r,2]; B:[2,r]; trainable=4r; full=4; PRE updates=2 at eta0.5',
      'First really prepare W0 from zero. Then optimize only the factors of an additive update. Editing any raw field restarts this complete declared experiment. The structural bound describes the exact-real factorization, while the saved effective matrix follows explicit binary64 operations.',
      { ...raw }, { adapterTrainableParameters, fullFineTuneParameters: 4, frozenBaseParameters: 4, storedBaseAndFactors: 4 + adapterTrainableParameters, structuralRankBound: rank, scale, fixedFeatures: 2, outputsPerSample: 2, trainSamples: 4, validationSamples: 4, preUpdates: 2, preEta: .5 });
    const data = transferData(trace, 'data');
    tensors.push(tensor('Data', [8, 7], ['Sample', 'DataField'], data.flat(), 'Actual once-prepared readonly55 data in texts.dataFields order; training rows0..3, held-out rows4..7.'));
    let preWeights = [0, 0, 0, 0];
    trace.add('pre_initial', 'Start actual PRE at positive-zero weights', 'weights=[+0,+0,+0,+0]',
      'These authored zeros start the feature-copy target task. The next three evaluations and two full-coordinate transitions actually construct the frozen base; no prepared fraction is inserted.',
      { source0: 0, source1: 0, source2: 0, source3: 0 }, { weight0: preWeights[0], weight1: preWeights[1], weight2: preWeights[2], weight3: preWeights[3] });
    tensors.push(tensor('pre_InitialWeights', [2, 2], ['Output', 'Feature'], preWeights, 'Actual PRE initialization: four authored floating positive zeros.'));
    const preMetrics: number[] = [], preTrajectory: number[] = [];
    let prepared: TransferEvaluation | undefined;
    for (let stage = 0; stage <= 2; stage++) {
      const prefix = `pre_stage_${stage}`, evaluated = evaluateTransfer(preWeights, data, 0, fullMask, trace, prefix);
      prepared = evaluated;
      const diagnosticOnly = Number(stage === 2), hasNextUpdate = Number(stage < 2);
      preMetrics.push(evaluated.trainHalfMSE, evaluated.validationHalfMSE); preTrajectory.push(...evaluated.weights);
      tensors.push(...evaluated.tensors, tensor(`${prefix}_Stats`, [4], ['StageField'], [evaluated.trainHalfMSE, evaluated.validationHalfMSE, diagnosticOnly, hasNextUpdate], 'Actual PRE losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors.'));
      trace.add(`${prefix}_stats`, 'Save the actual PRE state and its diagnostic status', 'diagnosticOnly=(stage==2); hasNextUpdate=(stage<2); losses belong to this evaluated W',
        'Stage zero precedes updates. Stages one and two follow complete simultaneous full-coordinate updates. Retain the final PRE gradient without a third step; its evaluated weights become the frozen adapter base.',
        { task: 0, stage, requestedUpdates: 2, weight0: evaluated.weights[0], weight1: evaluated.weights[1], weight2: evaluated.weights[2], weight3: evaluated.weights[3], trainHalfMSE: evaluated.trainHalfMSE, validationHalfMSE: evaluated.validationHalfMSE },
        { trainHalfMSE: evaluated.trainHalfMSE, validationHalfMSE: evaluated.validationHalfMSE, diagnosticOnly, hasNextUpdate });
      if (stage < 2) {
        const updated = transferSGD(evaluated.weights, evaluated.mathematicalGradient, evaluated.effectiveGradient, evaluated.mask, .5, trace, `pre_update_${stage + 1}`);
        preWeights = updated.weights; tensors.push(...updated.tensors);
      }
    }
    if (!prepared) throw new Error('The fixed PRE loop must evaluate stages zero through two.');
    tensors.push(
      tensor('pre_StageMetrics', [3, 2], ['Stage', 'Dataset'], preMetrics, 'Actual PRE stages0,1,2; training then independently evaluated held-out loss.'),
      tensor('pre_StageWeights', [3, 4], ['Stage', 'Coordinate'], preTrajectory, 'Actual PRE evaluated weights in row-major 00,01,10,11 order; two real updates separate the three states.'),
    );
    const base = [...prepared.weights];
    let A: number[] = Array.from({ length: 2 * rank }, (_, coordinate) => initialization === 0 && Math.floor(coordinate / 2) === coordinate % 2 ? 1 : 0);
    let B = Array.from({ length: 2 * rank }, () => 0);
    const initialInputs: Record<string, number> = { rank, alpha, initialization, scale, base0: base[0], base1: base[1], base2: base[2], base3: base[3] };
    const initialOutputs: Record<string, number> = { base0: base[0], base1: base[1], base2: base[2], base3: base[3] };
    for (let coordinate = 0; coordinate < 2 * rank; coordinate++) initialOutputs[`A${coordinate}`] = A[coordinate];
    for (let coordinate = 0; coordinate < 2 * rank; coordinate++) initialOutputs[`B${coordinate}`] = B[coordinate];
    trace.add('adapt_initial', 'Copy the actual PRE2 base and initialize both factors', 'base=copy(final evaluated PRE weights); A=initialization0?first r identity rows:positive zeros; B=positive zeros',
      'The four base entries are copied exactly and stay frozen for every adapter stage. Initialization chooses actual factor words and shapes. Identity-row A permits B to learn immediately; both-zero factors stall through the real bilinear chain rule.', initialInputs, initialOutputs);
    tensors.push(
      tensor('FrozenBase', [2, 2], ['Output', 'Feature'], base, 'Exact floating-word copy of final evaluated pre_stage_2_Weights; retained and never proposed during adapter SGD.'),
      tensor('adapt_InitialA', [rank, 2], ['Rank', 'Feature'], A, 'Actual first r identity rows for initialization0, or floating positive zeros for initialization1.'),
      tensor('adapt_InitialB', [2, rank], ['Output', 'Rank'], B, 'Actual floating positive-zero B for either initialization; no randomness.'),
    );
    const adaptMetrics: number[] = [], adaptAs: number[] = [], adaptBs: number[] = [], adaptWeights: number[] = [];
    let first: LoraEvaluation | undefined, final: LoraEvaluation | undefined;
    for (let stage = 0; stage <= updates; stage++) {
      const prefix = `adapt_stage_${stage}`, evaluated = evaluateLora(base, A, B, data, rank, alpha, trace, prefix);
      if (stage === 0) first = evaluated; final = evaluated;
      const diagnosticOnly = Number(stage === updates), hasNextUpdate = Number(stage < updates);
      adaptMetrics.push(evaluated.readout.trainHalfMSE, evaluated.readout.validationHalfMSE);
      adaptAs.push(...evaluated.A); adaptBs.push(...evaluated.B); adaptWeights.push(...evaluated.weights);
      tensors.push(...evaluated.tensors, tensor(`${prefix}_Stats`, [4], ['StageField'], [evaluated.readout.trainHalfMSE, evaluated.readout.validationHalfMSE, diagnosticOnly, hasNextUpdate], 'Actual adapter losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors.'));
      trace.add(`${prefix}_stats`, 'Save one complete adapter state and whether another step follows', 'diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses and both gradients belong to the saved factor pair',
        'Only actual evaluated states enter the trajectory. Stage zero already has a materialized matrix, eight forwards, two losses and both factor gradients. Final-stage gradients are diagnostic only. Even a stalled or zero-rate run retains all requested arithmetic and states.',
        { stage, requestedUpdates: updates, rank, alpha, initialization, eta, scale: evaluated.scale, trainHalfMSE: evaluated.readout.trainHalfMSE, validationHalfMSE: evaluated.readout.validationHalfMSE },
        { trainHalfMSE: evaluated.readout.trainHalfMSE, validationHalfMSE: evaluated.readout.validationHalfMSE, diagnosticOnly, hasNextUpdate });
      if (stage < updates) {
        const updated = loraSGD(evaluated.A, evaluated.B, evaluated.gradientA, evaluated.gradientB, rank, eta, trace, `adapt_update_${stage + 1}`);
        A = updated.A; B = updated.B; tensors.push(...updated.tensors);
      }
    }
    if (!first || !final) throw new Error('The validated adapter loop must evaluate stage zero.');
    const adapterStages = updates + 1, stageCount = 3 + adapterStages;
    tensors.push(
      tensor('adapt_StageMetrics', [adapterStages, 2], ['Stage', 'Dataset'], adaptMetrics, 'Only actual adapter stages0..updates; independent training and held-out losses.'),
      tensor('adapt_StageA', [adapterStages, rank, 2], ['Stage', 'Rank', 'Feature'], adaptAs, 'Exact copies of evaluated A at each actual adapter stage, including final diagnostic state.'),
      tensor('adapt_StageB', [adapterStages, 2, rank], ['Stage', 'Output', 'Rank'], adaptBs, 'Exact copies of evaluated B at each actual adapter stage; both factor histories reflect simultaneous commits.'),
      tensor('adapt_StageWeights', [adapterStages, 4], ['Stage', 'Coordinate'], adaptWeights, 'Actual rematerialized effective readout at each stage in row-major 00,01,10,11 order.'),
    );
    const samples = 8 * stageCount, factorContractions = 4 * rank * adapterStages;
    const work = {
      featureMaps: data.length, featureNegations: data.length, featureMaxSelections: 2 * data.length,
      preTargetCopies: 2 * data.length, adaptTargetScalings: 2 * data.length, adaptTargetAdditions: 2 * data.length,
      preparedWeightCopies: base.length, pretrainingStages: 3, adapterStages, stageCount,
      forwardSampleEvaluations: samples, forwardProducts: 4 * samples, forwardSums: 2 * samples,
      readoutGradientBatches: stageCount, readoutGradientContractions: 4 * stageCount, gradientRowContributions: 4 * stageCount,
      readoutGradientProducts: 16 * stageCount, readoutGradientAdditions: 16 * stageCount, readoutGradientDivisions: 4 * stageCount,
      preOptimizerBatches: 2, preCoordinateUpdates: 8,
      adapterEvaluations: adapterStages, scaleDivisions: 1 + adapterStages, materializationProducts: 4 * rank * adapterStages,
      materializationAdditions: 4 * rank * adapterStages, materializationScalings: 4 * adapterStages, baseAdditions: 4 * adapterStages,
      factorGradientContractions: factorContractions, factorGradientProducts: 2 * factorContractions,
      factorGradientAdditions: 2 * factorContractions, factorGradientScalings: factorContractions,
      adapterOptimizerBatches: updates, factorCoordinateUpdates: 4 * rank * updates,
      factorUpdateProducts: 4 * rank * updates, factorUpdateSubtractions: 4 * rank * updates, finalDiagnosticBatches: 2,
      lossSampleEvaluations: samples, lossComponentErrors: 2 * samples, lossSquares: 2 * samples, lossHalfDivisions: 2 * samples,
      lossOutputSums: samples, orderedLossAdditions: samples, datasetMeanDivisions: 2 * stageCount,
    };
    trace.add('finish', 'Report the actual final adapter losses and honest parameter counts', 'report saved final losses; factor trainables=4r versus full4; frozen base4 remains stored; structural exact-real rank bound=r',
      'Compare actual evaluated losses, not fitted curves. Rank one saves no trainable coordinates in this toy and rank two uses more; the frozen base remains stored. Structural rank concerns the real factorization and does not certify rounded-matrix rank. Counts describe source work, not measured time, memory or LLM performance.',
      { ...raw, scale, adaptValidationLoss: final.readout.validationHalfMSE, adaptTrainLoss: final.readout.trainHalfMSE, adapterTrainableParameters, structuralRankBound: rank, ...work },
      { adaptValidationLoss: final.readout.validationHalfMSE, adaptTrainLoss: final.readout.trainHalfMSE, adapterTrainableParameters, structuralRankBound: rank, ...work });
    const outputs: Record<string, number> = {
      adaptValidationLoss: final.readout.validationHalfMSE, adaptTrainLoss: final.readout.trainHalfMSE, adapterTrainableParameters, structuralRankBound: rank,
      rank, alpha, initialization, updates, eta, scale,
      fullFineTuneParameters: 4, frozenBaseParameters: 4, storedBaseAndFactors: 4 + adapterTrainableParameters,
      fixedFeatures: 2, outputsPerSample: 2, trainSamples: 4, validationSamples: 4, preUpdates: 2, preEta: .5,
      pretrainingTrainLoss: prepared.trainHalfMSE, pretrainingValidationLoss: prepared.validationHalfMSE,
      adaptInitialTrainLoss: first.readout.trainHalfMSE, adaptInitialValidationLoss: first.readout.validationHalfMSE,
      baseWeight0: base[0], baseWeight1: base[1], baseWeight2: base[2], baseWeight3: base[3],
      adaptWeight0: final.weights[0], adaptWeight1: final.weights[1], adaptWeight2: final.weights[2], adaptWeight3: final.weights[3],
      ...work, frames: trace.steps.length, tensorCount: tensors.length,
    };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV56 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
