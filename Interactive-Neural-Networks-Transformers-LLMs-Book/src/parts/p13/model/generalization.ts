import { finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';

export interface GeneralizationState { capacity: number; updates: number; corrupt: number; eta: number }
export interface GeneralizationTrace {
  steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void;
}
export interface GeneralizationEvaluation {
  theta: number[]; predictions: number[];
  observedTrainHalfMSE: number; cleanTrainHalfMSE: number; validationHalfMSE: number;
  mathematicalGradient: number[]; effectiveGradient: number[]; mask: number[];
  omissionMeans: number[]; omissionRange: number[]; tensors: TensorRecord[];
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
function vector(value: unknown, length: number, label: string): number[] {
  return dense(value, length, label).map((entry, i) => numeric(entry, `${label}[${i}]`));
}
function choice(value: number, label: string): void {
  if (value !== 0 && value !== 1) invalid(`${label} must be numeric 0 or 1.`);
}
function scope(prefix: string): void {
  if (typeof prefix !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
}
export function generalizationState(value: unknown): GeneralizationState {
  const names = ['capacity', 'updates', 'corrupt', 'eta'];
  const values = ownData(value, names, 'state').map((entry, i) => numeric(entry, names[i]));
  const [capacity, updates, corrupt, eta] = values;
  choice(capacity, 'capacity');
  if (!Number.isInteger(updates) || updates < 0 || updates > 3) invalid('updates must be an integer from 0 to 3.');
  choice(corrupt, 'corrupt');
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.');
  return snapshot({ capacity, updates, corrupt, eta });
}
export function generalizationTrace(): GeneralizationTrace {
  const steps: StepRecord[] = [], ids = new Set<string>();
  const trace: GeneralizationTrace = { steps, add(id, label, equation, explanation, inputs, outputs) {
    if (typeof id !== 'string' || !id || ids.has(id)) invalid('Trace IDs must be nonempty and unique.');
    const capturedInputs = Object.fromEntries(Object.entries(inputs)), capturedOutputs = Object.fromEntries(Object.entries(outputs));
    for (const [key, value] of [...Object.entries(capturedInputs), ...Object.entries(capturedOutputs)]) finite(value, key);
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    steps.push(snapshot({ id, label, equation, explanation, inputs: capturedInputs, outputs: capturedOutputs })); ids.add(id);
  } };
  return Object.freeze(trace);
}

// Rows are [x,phiPlus,phiMinus,cleanTarget,observedTarget]; only the first four train.
export function generalizationData(corruptValue: unknown, trace: GeneralizationTrace, prefix: string): number[][] {
  scope(prefix);
  const corrupt = numeric(corruptValue, 'corrupt'); choice(corrupt, 'corrupt');
  const xs = [-1, -.5, .5, 1, -.75, -.25, .25, .75];
  const rows = xs.map((x, i) => {
    const negatedX = finite(-x, 'negated x'), phiPlus = Math.max(0, x), phiMinus = Math.max(0, negatedX);
    const cleanTarget = Math.abs(x), corrupted = Number(i === 0 && corrupt === 1), observedTarget = corrupted ? 1.5 : cleanTarget;
    trace.add(`${prefix}_${i}`, 'Compute fixed ReLU features and authored targets', 'negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); cleanTarget=abs(x); observedTarget=corrupted?1.5:cleanTarget',
      'All eight nonzero inputs are authored and distinct. Only the first training label can be corrupted; validation labels remain clean. These fixed features are computed once.',
      { sample: i, training: Number(i < 4), x, zero: 0, corrupt, corruptTarget: 1.5 },
      { negatedX, phiPlus, phiMinus, cleanTarget, corrupted, observedTarget });
    return [x, phiPlus, phiMinus, cleanTarget, observedTarget];
  });
  return snapshot(rows);
}

export function evaluateGeneralization(thetaValue: unknown, dataValue: unknown, capacityValue: unknown, trace: GeneralizationTrace, prefix: string): GeneralizationEvaluation {
  scope(prefix);
  const theta = vector(thetaValue, 3, 'theta');
  const capturedRows = dense(dataValue, 8, 'data').map((row, i) => dense(row, 5, `data[${i}]`));
  const data = capturedRows.map((row, i) => row.map((entry, j) => numeric(entry, `data[${i}][${j}]`)));
  const capacity = numeric(capacityValue, 'capacity'); choice(capacity, 'capacity');
  const predictions: number[] = [], observedErrors: number[] = [], observedLosses: number[] = [], cleanLosses: number[] = [], validationLosses: number[] = [];
  const tensors: TensorRecord[] = [], forwardRows: number[] = [], trainLossRows: number[] = [], validationLossRows: number[] = [];
  const [aPlus, aMinus, b] = theta;
  data.forEach(([x, phiPlus, phiMinus, cleanTarget, observedTarget], i) => {
    const productPlus = finite(aPlus * phiPlus, 'positive feature product'), productMinus = finite(aMinus * phiMinus, 'negative feature product');
    const featureSum = finite(productPlus + productMinus, 'feature sum'), prediction = finite(featureSum + b, 'prediction');
    predictions.push(prediction); forwardRows.push(productPlus, productMinus, featureSum, prediction);
    trace.add(`${prefix}_forward_${i}`, 'Evaluate both fixed features at the same current theta', 'productPlus=aPlus*phiPlus; productMinus=aMinus*phiMinus; featureSum=productPlus+productMinus; prediction=featureSum+b',
      'Both products are performed in either capacity. Bias is added last; all eight rows use the same unchanged theta.',
      { sample: i, x, phiPlus, phiMinus, aPlus, aMinus, b }, { productPlus, productMinus, featureSum, prediction });
    const cleanError = finite(prediction - cleanTarget, 'clean error'), cleanSquare = finite(cleanError * cleanError, 'clean square'), cleanHalf = finite(cleanSquare / 2, 'clean half-loss');
    if (i < 4) {
      const observedError = finite(prediction - observedTarget, 'observed error'), observedSquare = finite(observedError * observedError, 'observed square'), observedHalf = finite(observedSquare / 2, 'observed half-loss');
      observedErrors.push(observedError); observedLosses.push(observedHalf); cleanLosses.push(cleanHalf);
      trainLossRows.push(observedTarget, observedError, observedSquare, observedHalf, cleanTarget, cleanError, cleanSquare, cleanHalf);
      trace.add(`${prefix}_loss_${i}`, 'Compute separate observed and clean training losses', 'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2; observedError=prediction-observedTarget; observedSquare=observedError*observedError; observedHalf=observedSquare/2',
        'Both sets of arithmetic are actually evaluated, even when the targets coincide. Only observed errors enter the optimizer.',
        { sample: i, prediction, observedTarget, cleanTarget, divisor: 2 }, { cleanError, cleanSquare, cleanHalf, observedError, observedSquare, observedHalf });
    } else {
      validationLosses.push(cleanHalf); validationLossRows.push(cleanTarget, cleanError, cleanSquare, cleanHalf);
      trace.add(`${prefix}_loss_${i}`, 'Compute a held-out clean validation loss', 'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2',
        'Validation never enters the training gradient. This is a real current-theta prediction, including at the final evaluated stage.',
        { sample: i, prediction, cleanTarget, divisor: 2 }, { cleanError, cleanSquare, cleanHalf });
    }
  });
  function mean(losses: number[], name: string): number {
    let sum = 0;
    const inputs: Record<string, number> = { initialSum: 0, divisor: 4 }, outputs: Record<string, number> = {};
    losses.forEach((loss, i) => { inputs[`loss${i}`] = loss; sum = finite(sum + loss, `${name} sum`); outputs[`sum${i}`] = sum; });
    const mean = finite(sum / 4, `${name} mean`); outputs.mean = mean;
    trace.add(`${prefix}_${name}`, 'Average four saved per-point half-losses in order', 'sum starts at +0; sum0=sum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4',
      'The association is sum(error squared divided by two) divided by four. Display rounding is never used as an operand.', inputs, outputs);
    return mean;
  }
  const observedTrainHalfMSE = mean(observedLosses, 'observed_mean'), cleanTrainHalfMSE = mean(cleanLosses, 'clean_mean'), validationHalfMSE = mean(validationLosses, 'validation_mean');
  const mathematicalGradient: number[] = [], gradientRows: number[] = [];
  for (let coordinate = 0; coordinate < 3; coordinate++) {
    let sum = 0;
    const inputs: Record<string, number> = { coordinate, initialSum: 0, divisor: 4 }, outputs: Record<string, number> = {};
    observedErrors.forEach((error, i) => {
      inputs[`error${i}`] = error;
      let contribution = error;
      if (coordinate < 2) {
        const feature = data[i][coordinate + 1]; inputs[`feature${i}`] = feature;
        contribution = finite(feature * error, 'gradient feature product'); outputs[`product${i}`] = contribution;
      }
      sum = finite(sum + contribution, 'gradient sum'); outputs[`sum${i}`] = sum;
      gradientRows.push(contribution, sum);
    });
    const gradient = finite(sum / 4, 'mathematical gradient'); outputs.gradient = gradient; mathematicalGradient.push(gradient);
    trace.add(`${prefix}_gradient_${coordinate}`, 'Differentiate the observed training objective',
      coordinate < 2 ? 'product_i=feature_i*observedError_i; sum starts at +0; sum_i=sum_previous+product_i in row order; gradient=sum3/4' : 'sum starts at +0; sum_i=sum_previous+observedError_i in row order; gradient=sum3/4',
      'All three mathematical gradients are evaluated, including the frozen coordinate and the final diagnostic stage. The bias sums errors directly without invented products.', inputs, outputs);
  }
  const mask = [1, capacity === 1 ? 1 : 0, 1], effectiveGradient = mathematicalGradient.map((g, j) => mask[j] === 1 ? g : 0);
  trace.add(`${prefix}_gate`, 'Select the enabled optimizer coordinates', 'mask=[1,capacity==1?1:0,1]; effective_j=mask_j==1?mathematical_j:+0',
    'This is a conditional selector, not a multiplication or a claim that a frozen coordinate has zero mathematical derivative.',
    { capacity, mathematical0: mathematicalGradient[0], mathematical1: mathematicalGradient[1], mathematical2: mathematicalGradient[2], frozenZero: 0 },
    { mask0: mask[0], mask1: mask[1], mask2: mask[2], effective0: effectiveGradient[0], effective1: effectiveGradient[1], effective2: effectiveGradient[2] });
  const omissionMeans: number[] = [], omissionRows: number[] = [];
  for (let omitted = 0; omitted < 4; omitted++) {
    let sum = 0, position = 0;
    const inputs: Record<string, number> = { omitted, initialSum: 0, divisor: 3 }, outputs: Record<string, number> = {};
    validationLosses.forEach((loss, i) => {
      if (i !== omitted) {
        inputs[`included${position}`] = i; inputs[`loss${position}`] = loss;
        sum = finite(sum + loss, 'omission sum'); outputs[`sum${position}`] = sum;
        omissionRows.push(i, loss, sum); position++;
      }
    });
    const mean = finite(sum / 3, 'omission mean'); outputs.mean = mean; omissionMeans.push(mean);
    trace.add(`${prefix}_omit_${omitted}`, 'Omit one saved validation loss and average the other three', 'sum starts at +0; add the three included saved half-losses in original index order; mean=sum2/3',
      'No retraining, resplit or extra forward evaluation occurs. Division by three is generally rounded binary64; these overlapping subsets describe membership sensitivity.', inputs, outputs);
  }
  let minimum = omissionMeans[0], maximum = omissionMeans[0];
  const rangeRows: number[] = [];
  for (let i = 1; i < 4; i++) {
    const value = omissionMeans[i], oldMinimum = minimum, oldMaximum = maximum;
    const lower = Number(value < oldMinimum), higher = Number(value > oldMaximum);
    minimum = lower === 1 ? value : oldMinimum; maximum = higher === 1 ? value : oldMaximum;
    rangeRows.push(value, oldMinimum, oldMaximum, lower, higher, minimum, maximum);
    trace.add(`${prefix}_range_${i}`, 'Compare actual omission means to the running range', 'lower=value<oldMinimum; higher=value>oldMaximum; minimum=lower?value:oldMinimum; maximum=higher?value:oldMaximum',
      'Initialize both endpoints from omission mean zero, then compare means one through three. The resulting descriptive range is not a confidence interval.',
      { omission: i, value, oldMinimum, oldMaximum }, { lower, higher, minimum, maximum });
  }
  tensors.push(
    tensor(`${prefix}_Theta`, [3], ['Coordinate'], theta, 'Actual saved represented theta in aPlus,aMinus,b order; no raw-editor bounds on derived coordinates.'),
    tensor(`${prefix}_Forward`, [8, 4], ['Sample', 'ForwardField'], forwardRows, 'Actual two products, feature sum and bias-last prediction, in texts.forwardFields order.'),
    tensor(`${prefix}_TrainLoss`, [4, 8], ['TrainSample', 'TrainLossField'], trainLossRows, 'Actual separately computed observed and clean fields in texts.trainLossFields order; authored truth remains distinct from optimizer labels.'),
    tensor(`${prefix}_ValidationLoss`, [4, 4], ['ValidationSample', 'ValidationLossField'], validationLossRows, 'Actual clean validation fields in texts.validationLossFields order; never gradient targets.'),
    tensor(`${prefix}_Means`, [3], ['Objective'], [observedTrainHalfMSE, cleanTrainHalfMSE, validationHalfMSE], 'Ordered observed training, clean training, clean validation half-MSE; each averages four saved half-losses.'),
    tensor(`${prefix}_GradientRows`, [3, 4, 2], ['Coordinate', 'TrainSample', 'GradientRowField'], gradientRows, 'Actual contribution and ordered partial sum; feature products for coordinates0/1, direct error contributions for bias2.'),
    tensor(`${prefix}_MathematicalGradient`, [3], ['Coordinate'], mathematicalGradient, 'All three observed-objective derivatives at the same saved theta; final-stage values are diagnostic.'),
    tensor(`${prefix}_EffectiveGradient`, [3], ['Coordinate'], effectiveGradient, 'Actual conditional optimizer selection; disabled coordinate is floating positive zero.'),
    tensor(`${prefix}_OmissionRows`, [4, 3, 3], ['Omission', 'IncludedPosition', 'OmissionRowField'], omissionRows, 'Included original index, saved loss and actual ordered partial sum; no total-minus-omitted shortcut.'),
    tensor(`${prefix}_OmissionMeans`, [4], ['Omission'], omissionMeans, 'Four actual division-by-three means in omitted-index order, generally rounded binary64.'),
    tensor(`${prefix}_RangeComparisons`, [3, 7], ['Comparison', 'RangeField'], rangeRows, 'Actual comparison operands, numeric flags and selected endpoints in texts.rangeFields order.'),
    tensor(`${prefix}_OmissionRange`, [2], ['Endpoint'], [minimum, maximum], 'Minimum then maximum of the four actual omission means; descriptive membership sensitivity only.'),
  );
  return snapshot({ theta, predictions, observedTrainHalfMSE, cleanTrainHalfMSE, validationHalfMSE, mathematicalGradient, effectiveGradient, mask, omissionMeans, omissionRange: [minimum, maximum], tensors });
}

export function generalizationSGD(thetaValue: unknown, mathematicalValue: unknown, effectiveValue: unknown, capacityValue: unknown, etaValue: unknown, trace: GeneralizationTrace, prefix: string): { theta: number[]; tensors: TensorRecord[] } {
  scope(prefix);
  const theta = vector(thetaValue, 3, 'theta'), mathematical = vector(mathematicalValue, 3, 'mathematical'), effective = vector(effectiveValue, 3, 'effective');
  const capacity = numeric(capacityValue, 'capacity'), eta = numeric(etaValue, 'eta');
  choice(capacity, 'capacity');
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.');
  const mask = [1, capacity === 1 ? 1 : 0, 1];
  for (let j = 0; j < 3; j++) if (!Object.is(effective[j], mask[j] === 1 ? mathematical[j] : 0)) invalid(`effective[${j}] must match the conditional mathematical gradient.`);
  if (capacity === 0 && !Object.is(theta[1], 0)) invalid('Restricted theta[1] must be positive zero.');
  const next: number[] = [], rows: number[] = [];
  for (let j = 0; j < 3; j++) {
    const old = theta[j], gradient = mathematical[j], selected = effective[j], enabled = mask[j];
    const delta = finite(eta * selected, 'SGD delta'), proposed = finite(old - delta, 'SGD proposed'), committed = enabled === 1 ? proposed : 0;
    next.push(committed); rows.push(old, gradient, selected, enabled, delta, proposed, committed);
    trace.add(`${prefix}_coordinate_${j}`, 'Propose one coordinate from the same old state', 'delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:+0',
      'All three stored coordinates get real delta/proposal records. The frozen coordinate commits positive zero; no new coordinate is used to recompute another gradient.',
      { coordinate: j, old, mathematical: gradient, effective: selected, enabled, eta, frozenZero: 0 }, { delta, proposed, committed });
  }
  trace.add(`${prefix}_commit`, 'Publish the three simultaneous SGD coordinates together', 'nextTheta=[committed0,committed1,committed2]',
    'This completes exactly one optimizer batch. A subsequent stage genuinely reevaluates all eight samples; no final diagnostic gradient causes another update.',
    { old0: theta[0], old1: theta[1], old2: theta[2] }, { theta0: next[0], theta1: next[1], theta2: next[2] });
  return snapshot({ theta: next, tensors: [tensor(`${prefix}_Update`, [3, 7], ['Coordinate', 'UpdateField'], rows, 'Actual old, mathematical, effective, enabled, delta, proposed, committed fields in texts.updateFields order; all proposals use the same old theta.')] });
}
