import { finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';

export interface TransferState { preUpdates: number; updates: number; scope: number; eta: number }
// The observer is trusted; helpers validate their inputs, not the observer's identity or implementation.
export interface TransferTrace {
  steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void;
}
export interface TransferEvaluation {
  weights: number[]; predictions: number[]; trainHalfMSE: number; validationHalfMSE: number;
  mathematicalGradient: number[]; effectiveGradient: number[]; mask: number[]; tensors: TensorRecord[];
}
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
function ownData(value: unknown, names: readonly string[], label: string): unknown[] {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid(`${label} must be a plain object.`);
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid(`${label} must have exactly ${names.join(', ')} as own fields.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  return descriptors.map(descriptor => descriptor.value);
}
function dense(value: unknown, length: number, label: string): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) invalid(`${label} must be a dense ordinary array.`);
  if (Object.getOwnPropertyDescriptor(value, 'length')!.value !== length) throw new NumericalFault('SHAPE_MISMATCH', `${label} requires exactly ${length} entries.`);
  const names = Array.from({ length }, (_, i) => String(i));
  if (Reflect.ownKeys(value).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key)))) invalid(`${label} allows only indexed data and length.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}[${key}] must be an own data entry, not a hole or accessor.`);
    return descriptor;
  });
  return descriptors.map(descriptor => descriptor.value);
}
function numbers(values: unknown[], label: string): number[] { return values.map((value, i) => numeric(value, `${label}[${i}]`)); }
function dataShape(value: unknown): unknown[][] { return dense(value, 8, 'data').map((row, i) => dense(row, 7, `data[${i}]`)); }
function dataNumbers(rows: unknown[][]): number[][] { return rows.map((row, i) => numbers(row, `data[${i}]`)); }
function choice(value: number, label: string): void { if (value !== 0 && value !== 1) invalid(`${label} must be numeric 0 or 1.`); }
function selectors(mask: number[]): void { mask.forEach((value, i) => choice(value, `mask[${i}]`)); }
function scope(prefix: string): void {
  if (typeof prefix !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
}
export function transferState(value: unknown): TransferState {
  const names = ['preUpdates', 'updates', 'scope', 'eta'];
  const [preUpdates, updates, adaptScope, eta] = ownData(value, names, 'state').map((entry, i) => numeric(entry, names[i]));
  if (!Number.isInteger(preUpdates) || preUpdates < 0 || preUpdates > 3) invalid('preUpdates must be an integer from 0 to 3.');
  if (!Number.isInteger(updates) || updates < 0 || updates > 3) invalid('updates must be an integer from 0 to 3.');
  choice(adaptScope, 'scope');
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.');
  return snapshot({ preUpdates, updates, scope: adaptScope, eta });
}
export function transferTrace(): TransferTrace {
  const steps: StepRecord[] = [], ids = new Set<string>();
  return Object.freeze({ steps, add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    if (typeof id !== 'string' || !id || ids.has(id)) invalid('Trace IDs must be nonempty and unique.');
    const capturedInputs = Object.fromEntries(Object.entries(inputs)), capturedOutputs = Object.fromEntries(Object.entries(outputs));
    for (const [key, value] of [...Object.entries(capturedInputs), ...Object.entries(capturedOutputs)]) finite(value, key);
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    steps.push(snapshot({ id, label, equation, explanation, inputs: capturedInputs, outputs: capturedOutputs })); ids.add(id);
  } });
}

// Rows: x, phiPlus, phiMinus, preTarget0, preTarget1, adaptTarget0, adaptTarget1.
export function transferData(trace: TransferTrace, prefix: string): number[][] {
  scope(prefix);
  const xs = [-1, -.5, .5, 1, -.75, -.25, .25, .75];
  const data = xs.map((x, sample) => {
    const negatedX = finite(-x, 'negated x'), phiPlus = Math.max(0, x), phiMinus = Math.max(0, negatedX);
    const preTarget0 = phiPlus, preTarget1 = phiMinus;
    const scaledMinus = finite(.5 * phiMinus, 'scaled negative feature'), adaptTarget0 = finite(phiPlus + scaledMinus, 'adaptation target 0');
    const scaledPlus = finite(-.5 * phiPlus, 'scaled positive feature'), adaptTarget1 = finite(scaledPlus + phiMinus, 'adaptation target 1');
    trace.add(`${prefix}_${sample}`, 'Prepare the two fixed features and both target pairs', 'negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); preTarget0=phiPlus; preTarget1=phiMinus; scaledMinus=0.5*phiMinus; adaptTarget0=phiPlus+scaledMinus; scaledPlus=-0.5*phiPlus; adaptTarget1=scaledPlus+phiMinus',
      'A feature is a number supplied to the readout. These ReLU features keep the positive and negative parts of the input separate. Pretraining asks for the features themselves; adaptation changes the desired two outputs. The first four authored inputs train the readout and the last four only evaluate it. Features and targets are prepared once.',
      { sample, training: Number(sample < 4), x, positiveZero: 0, positiveHalf: .5, negativeHalf: -.5 },
      { negatedX, phiPlus, phiMinus, preTarget0, preTarget1, scaledMinus, adaptTarget0, scaledPlus, adaptTarget1 });
    return [x, phiPlus, phiMinus, preTarget0, preTarget1, adaptTarget0, adaptTarget1];
  });
  return snapshot(data);
}

function losses(predictions: number[], data: number[][], task: number, trace: TransferTrace, prefix: string) {
  const errors: number[] = [], sampleLosses: number[] = [], rows: number[] = [], reductions: number[] = [], means: number[] = [];
  for (let sample = 0; sample < 8; sample++) {
    const prediction0 = predictions[2 * sample], prediction1 = predictions[2 * sample + 1];
    const target0 = data[sample][task === 0 ? 3 : 5], target1 = data[sample][task === 0 ? 4 : 6];
    const error0 = finite(prediction0 - target0, 'output 0 error'), error1 = finite(prediction1 - target1, 'output 1 error');
    const square0 = finite(error0 * error0, 'output 0 square'), square1 = finite(error1 * error1, 'output 1 square');
    const half0 = finite(square0 / 2, 'output 0 half-loss'), half1 = finite(square1 / 2, 'output 1 half-loss');
    const sampleLoss = finite(half0 + half1, 'sample loss');
    errors.push(error0, error1); sampleLosses.push(sampleLoss);
    rows.push(target0, target1, error0, error1, square0, square1, half0, half1, sampleLoss);
    trace.add(`${prefix}_loss_${sample}`, 'Measure the two output errors for one sample', 'error0=prediction0-target0; error1=prediction1-target1; square0=error0*error0; square1=error1*error1; half0=square0/2; half1=square1/2; sampleLoss=half0+half1',
      'Each output is a scalar regression value, so its signed error is a difference of numbers. Squaring makes either error direction costly. Add the two half-losses to obtain one sample loss; the later average counts four samples, not eight output coordinates.',
      { sample, task, prediction0, prediction1, target0, target1, divisor: 2 },
      { error0, error1, square0, square1, half0, half1, sampleLoss });
  }
  for (let dataset = 0; dataset < 2; dataset++) {
    const inputs: Record<string, number> = { dataset, initialSum: 0, divisor: 4 }, outputs: Record<string, number> = {};
    let sum = 0;
    for (let row = 0; row < 4; row++) {
      const loss = sampleLosses[4 * dataset + row], oldSum = sum;
      sum = finite(oldSum + loss, 'dataset loss sum');
      inputs[`loss${row}`] = loss; outputs[`sum${row}`] = sum; reductions.push(loss, oldSum, sum);
    }
    const mean = finite(sum / 4, 'dataset mean'); means.push(mean); outputs.mean = mean;
    trace.add(`${prefix}_mean_${dataset}`, 'Average four saved sample losses in their original order', 'sum starts at +0; sum0=initialSum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4',
      'Dataset zero is training; dataset one is held-out validation. Both means are computed independently from their saved sample losses. Validation never contributes a gradient. This ordered average does not divide each output error by eight.', inputs, outputs);
  }
  return { errors, trainHalfMSE: means[0], validationHalfMSE: means[1], tensors: [
    tensor(`${prefix}_Loss`, [8, 9], ['Sample', 'LossField'], rows, 'Actual target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss in sample order; each sample loss sums both output half-losses.'),
    tensor(`${prefix}_Reductions`, [2, 4, 3], ['Dataset', 'DatasetSample', 'ReductionField'], reductions, 'Actual saved loss, oldSum, sum for each ordered four-sample reduction, training then validation, each initialized at floating positive zero.'),
    tensor(`${prefix}_Means`, [2], ['Dataset'], means, 'Actual independent training and validation means; each divides its own ordered four-sample sum by floating four.'),
  ] };
}

export function evaluateTransfer(weightsValue: unknown, dataValue: unknown, taskValue: unknown, maskValue: unknown, trace: TransferTrace, prefix: string): TransferEvaluation {
  scope(prefix);
  const capturedWeights = dense(weightsValue, 4, 'weights'), capturedData = dataShape(dataValue), capturedMask = dense(maskValue, 4, 'mask');
  const weights = numbers(capturedWeights, 'weights'), data = dataNumbers(capturedData), task = numeric(taskValue, 'task'), mask = numbers(capturedMask, 'mask');
  choice(task, 'task'); selectors(mask);
  const predictions: number[] = [], forwardRows: number[] = [];
  const [w00, w01, w10, w11] = weights;
  for (let sample = 0; sample < 8; sample++) {
    const [x, phiPlus, phiMinus] = data[sample];
    const product00 = finite(w00 * phiPlus, 'forward product 00'), product01 = finite(w01 * phiMinus, 'forward product 01');
    const product10 = finite(w10 * phiPlus, 'forward product 10'), product11 = finite(w11 * phiMinus, 'forward product 11');
    const prediction0 = finite(product00 + product01, 'prediction 0'), prediction1 = finite(product10 + product11, 'prediction 1');
    predictions.push(prediction0, prediction1); forwardRows.push(product00, product01, product10, product11, prediction0, prediction1);
    trace.add(`${prefix}_forward_${sample}`, 'Read out two numbers from the same fixed feature column', 'product00=w00*phiPlus; product01=w01*phiMinus; product10=w10*phiPlus; product11=w11*phiMinus; prediction0=product00+product01; prediction1=product10+product11',
      'W has two output rows and two feature columns. Multiplying W:[2,2] by phi:[2,1] gives a two-number column. All four products and both sums are performed, including zero products. Every sample in this evaluation uses these same four weights, with no bias or softmax.',
      { sample, x, phiPlus, phiMinus, w00, w01, w10, w11 }, { product00, product01, product10, product11, prediction0, prediction1 });
  }
  const measured = losses(predictions, data, task, trace, prefix);
  const mathematicalGradient: number[] = [], effectiveGradient: number[] = [], gradientRows: number[] = [];
  for (let coordinate = 0; coordinate < 4; coordinate++) {
    const output = Math.floor(coordinate / 2), feature = coordinate % 2;
    const inputs: Record<string, number> = { coordinate, output, feature, initialSum: 0, divisor: 4 }, outputs: Record<string, number> = {};
    let sum = 0;
    for (let sample = 0; sample < 4; sample++) {
      const error = measured.errors[2 * sample + output], featureValue = data[sample][1 + feature], oldSum = sum;
      const contribution = finite(error * featureValue, 'gradient contribution'); sum = finite(oldSum + contribution, 'gradient sum');
      inputs[`error${sample}`] = error; inputs[`feature${sample}`] = featureValue;
      outputs[`contribution${sample}`] = contribution; outputs[`sum${sample}`] = sum;
      gradientRows.push(error, featureValue, contribution, oldSum, sum);
    }
    const mathematical = finite(sum / 4, 'mathematical gradient'); mathematicalGradient.push(mathematical); outputs.mathematical = mathematical;
    trace.add(`${prefix}_gradient_${coordinate}`, 'Differentiate one readout coordinate using training errors', 'contribution_j=error_j*feature_j; sum starts at +0 and adds contributions in training-row order; mathematical=sum3/4',
      'A gradient says how the training mean changes when one weight changes slightly. For this linear readout, a weight changes its output in proportion to its feature, giving error times feature. Average the four training contributions. Compute every coordinate even when adaptation will freeze it; final-stage gradients are observations, not extra updates.', inputs, outputs);
  }
  const maskInputs: Record<string, number> = { positiveZero: 0 }, maskOutputs: Record<string, number> = {};
  for (let coordinate = 0; coordinate < 4; coordinate++) {
    const mathematical = mathematicalGradient[coordinate], enabled = mask[coordinate], effective = enabled === 1 ? mathematical : 0;
    effectiveGradient.push(effective); maskInputs[`mathematical${coordinate}`] = mathematical; maskInputs[`enabled${coordinate}`] = enabled; maskOutputs[`effective${coordinate}`] = effective;
  }
  trace.add(`${prefix}_mask`, 'Choose which derivatives the optimizer may use', 'effective_i=enabled_i==1?mathematical_i:+0',
    'The mathematical derivative describes the loss even for a frozen weight. The effective derivative is the optimizer input: retain that derivative for an enabled weight and select positive zero otherwise. This is a conditional choice, not multiplication by a mask.', maskInputs, maskOutputs);
  const maskTensor = tensor(`${prefix}_Mask`, [2, 2], ['Output', 'Feature'], mask, 'Actual numeric zero-or-one selectors in row-major W order; integer values select effective gradients, never rescale features.');
  maskTensor.dtype = 'int32'; maskTensor.precision = 0;
  const tensors = [
    tensor(`${prefix}_Weights`, [2, 2], ['Output', 'Feature'], weights, 'Detached actual same-state W, row-major 00,01,10,11; arbitrary finite represented weights are permitted.'),
    tensor(`${prefix}_Predictions`, [8, 2], ['Sample', 'Output'], predictions, 'Actual two-output predictions from all four products and both sums per sample, with the same W for all eight rows.'),
    tensor(`${prefix}_Forward`, [8, 6], ['Sample', 'ForwardField'], forwardRows, 'Actual product00,product01,product10,product11,prediction0,prediction1; no zero-product shortcut.'),
    ...measured.tensors,
    tensor(`${prefix}_GradientRows`, [4, 4, 5], ['Coordinate', 'TrainSample', 'GradientRowField'], gradientRows, 'Actual error,feature,contribution,oldSum,sum in coordinate-major then training-row order; each contraction starts at floating positive zero.'),
    tensor(`${prefix}_MathematicalGradient`, [2, 2], ['Output', 'Feature'], mathematicalGradient, 'All four actual derivatives of the current training objective; the final cohort stage is diagnostic only.'),
    tensor(`${prefix}_EffectiveGradient`, [2, 2], ['Output', 'Feature'], effectiveGradient, 'Actual conditional mathematical-gradient or floating-positive-zero selection, in row-major W order.'), maskTensor,
  ];
  return snapshot({ weights, predictions, trainHalfMSE: measured.trainHalfMSE, validationHalfMSE: measured.validationHalfMSE, mathematicalGradient, effectiveGradient, mask, tensors });
}

export function transferSGD(weightsValue: unknown, mathematicalValue: unknown, effectiveValue: unknown, maskValue: unknown, etaValue: unknown, trace: TransferTrace, prefix: string): { weights: number[]; tensors: TensorRecord[] } {
  scope(prefix);
  const capturedWeights = dense(weightsValue, 4, 'weights'), capturedMathematical = dense(mathematicalValue, 4, 'mathematical');
  const capturedEffective = dense(effectiveValue, 4, 'effective'), capturedMask = dense(maskValue, 4, 'mask');
  const weights = numbers(capturedWeights, 'weights'), mathematical = numbers(capturedMathematical, 'mathematical');
  const effective = numbers(capturedEffective, 'effective'), mask = numbers(capturedMask, 'mask'), eta = numeric(etaValue, 'eta');
  selectors(mask);
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.');
  for (let coordinate = 0; coordinate < 4; coordinate++)
    if (!Object.is(effective[coordinate], mask[coordinate] === 1 ? mathematical[coordinate] : 0)) invalid(`effective[${coordinate}] must match the conditional mathematical gradient.`);
  const next: number[] = [], rows: number[] = [];
  for (let coordinate = 0; coordinate < 4; coordinate++) {
    const old = weights[coordinate], gradient = mathematical[coordinate], selected = effective[coordinate], enabled = mask[coordinate];
    const delta = finite(eta * selected, 'SGD delta'), proposed = finite(old - delta, 'SGD proposed'), committed = enabled === 1 ? proposed : old;
    next.push(committed); rows.push(old, gradient, selected, enabled, delta, proposed, committed);
    trace.add(`${prefix}_coordinate_${coordinate}`, 'Propose one weight change from the same old state', 'delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:old',
      'Subtracting a positive gradient lowers a weight; subtracting a negative one raises it. Every coordinate gets a real multiplication and subtraction, including frozen coordinates. A frozen weight keeps its exact old value and zero sign. All proposals use the unchanged old weights and saved gradients.',
      { coordinate, old, mathematical: gradient, effective: selected, enabled, eta }, { delta, proposed, committed });
  }
  trace.add(`${prefix}_commit`, 'Publish all four proposed coordinates together', 'nextWeights=[committed0,committed1,committed2,committed3]',
    'This simultaneous publication completes one optimizer step. No coordinate update changes a gradient used for another coordinate. A later stage evaluates the resulting weights again; its final diagnostic gradient causes no additional step.',
    { old0: weights[0], old1: weights[1], old2: weights[2], old3: weights[3] }, { weight0: next[0], weight1: next[1], weight2: next[2], weight3: next[3] });
  return snapshot({ weights: next, tensors: [tensor(`${prefix}_Update`, [4, 7], ['Coordinate', 'UpdateField'], rows, 'Actual old,mathematical,effective,enabled,delta,proposed,committed; enabled is an integer VALUE in this mixed float table. Frozen commits copy the old word, including nonzero values and negative zero.')] });
}

export function memorizeTransfer(dataValue: unknown, preparedPredictionsValue: unknown, trace: TransferTrace, prefix: string): { predictions: number[]; matches: number[]; trainHalfMSE: number; validationHalfMSE: number; tensors: TensorRecord[] } {
  scope(prefix);
  const capturedData = dataShape(dataValue), capturedPrepared = dense(preparedPredictionsValue, 16, 'preparedPredictions');
  const data = dataNumbers(capturedData), prepared = numbers(capturedPrepared, 'preparedPredictions');
  const dictionary: number[][] = [], dictionaryInputs: Record<string, number> = {}, dictionaryOutputs: Record<string, number> = {};
  for (let key = 0; key < 4; key++) {
    const [x, , , , , target0, target1] = data[key]; dictionary.push([x, target0, target1]);
    dictionaryInputs[`dataX${key}`] = x; dictionaryInputs[`dataTarget${key}_0`] = target0; dictionaryInputs[`dataTarget${key}_1`] = target1;
    dictionaryOutputs[`key${key}`] = x; dictionaryOutputs[`target${key}_0`] = target0; dictionaryOutputs[`target${key}_1`] = target1;
  }
  trace.add(`${prefix}_dictionary`, 'Copy four training keys and their two desired outputs', 'dictionary_j=[trainX_j,adaptTarget0_j,adaptTarget1_j], j=0..3',
    'This explicit lookup stores four keys and eight target values, twelve extra numeric slots. It is a constructed counterexample, not a neural network trained by gradient descent. Its fallback will reuse the already saved prepared predictions.', dictionaryInputs, dictionaryOutputs);
  const predictions: number[] = [], matches: number[] = [], comparisonRows: number[] = [], selectionRows: number[] = [];
  for (let sample = 0; sample < 8; sample++) {
    const x = data[sample][0], scanInputs: Record<string, number> = { sample, x, noMatch: -1 }, scanOutputs: Record<string, number> = {};
    let match = -1;
    for (let key = 0; key < 4; key++) {
      const keyX = dictionary[key][0], oldMatch = match, equal = Number(x === keyX);
      match = oldMatch === -1 && equal === 1 ? key : oldMatch;
      scanInputs[`key${key}`] = keyX; scanOutputs[`equal${key}`] = equal; scanOutputs[`match${key}`] = match;
      comparisonRows.push(x, keyX, equal, oldMatch, match);
    }
    matches.push(match);
    trace.add(`${prefix}_scan_${sample}`, 'Compare this input with every stored training key', 'match starts at -1; for key0..3: equal=(x==keyX); match=(oldMatch==-1 and equal==1)?keyIndex:oldMatch',
      'Perform all four equality comparisons even after finding a match. Keep the first matching index; minus one means none. The fixed eight inputs have four training matches and four held-out misses. If a caller supplies duplicate coherent keys, the first match still wins.', scanInputs, scanOutputs);
    const sourceKind = match === -1 ? 1 : 0, sourceSample = match === -1 ? sample : match;
    const sourceIndex0 = match === -1 ? 2 * sample : 3 * match + 1, sourceIndex1 = sourceIndex0 + 1;
    const source0 = match === -1 ? prepared[2 * sample] : dictionary[match][1], source1 = match === -1 ? prepared[2 * sample + 1] : dictionary[match][2];
    const prediction0 = source0, prediction1 = source1; predictions.push(prediction0, prediction1);
    selectionRows.push(match, sourceKind, sourceSample, sourceIndex0, sourceIndex1, source0, source1, prediction0, prediction1);
    const selectionInputs: Record<string, number> = { sample, match, prepared0: prepared[2 * sample], prepared1: prepared[2 * sample + 1] };
    if (match !== -1) { selectionInputs.matchedDictionary0 = dictionary[match][1]; selectionInputs.matchedDictionary1 = dictionary[match][2]; }
    trace.add(`${prefix}_select_${sample}`, 'Copy a matched target pair or this sample\'s saved prepared pair', 'sourceKind=match==-1?1:0; sourceSample=match==-1?sample:match; sourceIndex0=match==-1?2*sample:3*match+1; sourceIndex1=sourceIndex0+1; source0=match==-1?prepared0:matchedDictionary0; source1=match==-1?prepared1:matchedDictionary1; prediction0=source0; prediction1=source1',
      'Source zero is the dictionary target pair at the first matching training index: in the stored [4,3] dictionary, flat positions 3*match+1 and 3*match+2 skip its x key. Source one is the saved prepared-network prediction at this same sample, at flat positions 2*sample and 2*sample+1 before adaptation. Copy both output values without another neural forward. A perfect lookup fit on training keys says nothing about the missing inputs.',
      selectionInputs, { sourceKind, sourceSample, sourceIndex0, sourceIndex1, source0, source1, prediction0, prediction1 });
  }
  const measured = losses(predictions, data, 1, trace, prefix);
  const matchesTensor = tensor(`${prefix}_Matches`, [8], ['Sample'], matches, 'Actual first matching training-key index or minus one for every sample; fixed data gives four matches and four misses.');
  matchesTensor.dtype = 'int32'; matchesTensor.precision = 0;
  return snapshot({ predictions, matches, trainHalfMSE: measured.trainHalfMSE, validationHalfMSE: measured.validationHalfMSE, tensors: [
    tensor(`${prefix}_Dictionary`, [4, 3], ['TrainKey', 'DictionaryField'], dictionary.flat(), 'Actual copied training x,adaptTarget0,adaptTarget1; four keys plus eight target values, twelve extra numeric slots.'),
    tensor(`${prefix}_Comparisons`, [8, 4, 5], ['Sample', 'TrainKey', 'ComparisonField'], comparisonRows, 'Actual x,keyX,equal,oldMatch,match for all 32 comparisons; equal and both match columns are integer VALUE positions in this mixed float table.'),
    tensor(`${prefix}_Selections`, [8, 9], ['Sample', 'SelectionField'], selectionRows, 'Actual match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1; first five columns are integer VALUE positions. Source zero indexes target columns at 3*match+1 and 3*match+2 in the flat stored Dictionary:[4,3]; source one indexes 2*sample and 2*sample+1 in the flat saved prepared Predictions:[8,2].'),
    tensor(`${prefix}_Predictions`, [8, 2], ['Sample', 'Output'], predictions, 'Actual selected two-output values; no new neural forward, gradient or optimizer step.'), matchesTensor, ...measured.tensors,
  ] });
}
