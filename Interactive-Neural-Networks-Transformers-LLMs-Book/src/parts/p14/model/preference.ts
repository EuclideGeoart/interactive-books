import { finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';

export interface PreferenceState {
  policyA: number; policyB: number; referenceA: number; referenceB: number; preferred: number; beta: number;
}
export interface ElementaryRecord { id: string; kind: 'exp' | 'log1p'; input: number; output: number }
// The observer is trusted structurally; the factory guards both sides of its own saved frames.
export interface PreferenceTrace {
  steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void;
}
export interface PreferenceEvaluation {
  state: PreferenceState; loss: number; margin: number; probability: number; complement: number;
  formalGradient: number[]; effectiveGradient: number[]; mask: number[]; elementary: ElementaryRecord[]; tensors: TensorRecord[];
}
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
export function preferenceState(value: unknown): PreferenceState {
  const names = ['policyA', 'policyB', 'referenceA', 'referenceB', 'preferred', 'beta'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid('state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.');
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  const entries = descriptors.map((descriptor, i) => numeric(descriptor.value, names[i]));
  const [policyA, policyB, referenceA, referenceB, preferred, beta] = entries;
  for (let i = 0; i < 4; i++) if (entries[i] < -8 || entries[i] > -1) invalid(`${names[i]} must be between -8 and -1.`);
  if (preferred !== 0 && preferred !== 1) invalid('preferred must be numeric 0 or 1.');
  if (beta < 0 || beta > 2) invalid('beta must be between 0 and 2.');
  return snapshot({ policyA, policyB, referenceA, referenceB, preferred, beta });
}
export function preferenceTrace(): PreferenceTrace {
  const steps: StepRecord[] = [], ids = new Set<string>();
  return Object.freeze({ steps, add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    if (typeof id !== 'string' || !id || ids.has(id)) invalid('Trace IDs must be nonempty and unique.');
    const capturedInputs = Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, numeric(value, `${id}.inputs.${key}`)]));
    const capturedOutputs = Object.fromEntries(Object.entries(outputs).map(([key, value]) => [key, numeric(value, `${id}.outputs.${key}`)]));
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    steps.push(snapshot({ id, label, equation, explanation, inputs: capturedInputs, outputs: capturedOutputs })); ids.add(id);
  } });
}

export function evaluatePreference(value: unknown, trace: PreferenceTrace, prefix: string): PreferenceEvaluation {
  const state = preferenceState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const { policyA, policyB, referenceA, referenceB, preferred, beta } = state;
  const elementary: ElementaryRecord[] = [];
  function native(suffix: string, kind: 'exp' | 'log1p', input: number): number {
    const id = `${prefix}_${suffix}`;
    numeric(input, `${id} argument`);
    const output = numeric(kind === 'exp' ? Math.exp(input) : Math.log1p(input), `${id} value`);
    elementary.push({ id, kind, input, output });
    trace.add(id, kind === 'exp' ? 'Evaluate this actual exponential occurrence' : 'Evaluate the actual stable logarithm occurrence',
      kind === 'exp' ? 'value=exp(argument)' : 'value=log1p(argument)',
      kind === 'exp' ? 'Record this call separately even when another argument is equal. Raw response probabilities and the stable loss term have distinct occurrences.' : 'Reuse the actual stable exponential as the argument. log1p evaluates log(1+argument) without first rounding that addition in this producer.',
      { argument: input }, { value: output });
    return output;
  }
  const policyProbabilityA = native('policyA_exp', 'exp', policyA);
  const policyProbabilityB = native('policyB_exp', 'exp', policyB);
  const referenceProbabilityA = native('referenceA_exp', 'exp', referenceA);
  const referenceProbabilityB = native('referenceB_exp', 'exp', referenceB);
  const policySum = finite(policyProbabilityA + policyProbabilityB, 'policy pair sum');
  const referenceSum = finite(referenceProbabilityA + referenceProbabilityB, 'reference pair sum');
  const policyRemaining = finite(1 - policySum, 'policy remaining mass');
  const referenceRemaining = finite(1 - referenceSum, 'reference remaining mass');
  trace.add(`${prefix}_masses`, 'Keep the probability mass outside the two authored responses', 'policySum=policyProbabilityA+policyProbabilityB; referenceSum=referenceProbabilityA+referenceProbabilityB; policyRemaining=1-policySum; referenceRemaining=1-referenceSum',
    'These are probabilities from log-probabilities, not a softmax over A and B. Their sums are below one in the admitted range; the rest belongs to unspecified other outcomes. Do not renormalize the pair.',
    { policyProbabilityA, policyProbabilityB, referenceProbabilityA, referenceProbabilityB, one: 1 },
    { policySum, referenceSum, policyRemaining, referenceRemaining });
  const chosenPolicy = preferred === 0 ? policyA : policyB, rejectedPolicy = preferred === 0 ? policyB : policyA;
  const chosenReference = preferred === 0 ? referenceA : referenceB, rejectedReference = preferred === 0 ? referenceB : referenceA;
  trace.add(`${prefix}_selection`, 'Use the label to select chosen and rejected log-probabilities', 'chosenPolicy=preferred==0?policyA:policyB; rejectedPolicy=preferred==0?policyB:policyA; chosenReference=preferred==0?referenceA:referenceB; rejectedReference=preferred==0?referenceB:referenceA',
    'Label zero chooses A; label one chooses B. These are copies of the actual raw log-probabilities. The authored label is a ranking for this example, not evidence of truth or safety.',
    { preferred, policyA, policyB, referenceA, referenceB }, { chosenPolicy, rejectedPolicy, chosenReference, rejectedReference });
  const dPolicy = finite(chosenPolicy - rejectedPolicy, 'policy log-probability difference');
  const dReference = finite(chosenReference - rejectedReference, 'reference log-probability difference');
  const delta = finite(dPolicy - dReference, 'reference-relative difference');
  const margin = finite(beta * delta, 'relative margin');
  trace.add(`${prefix}_relative`, 'Compare the policy preference against the reference preference', 'dPolicy=chosenPolicy-rejectedPolicy; dReference=chosenReference-rejectedReference; delta=dPolicy-dReference; margin=beta*delta',
    'Each difference is in natural-log units. Delta measures the change in the labeled preference relative to the reference; beta scales that comparison. These are separate saved subtractions and one multiplication, including beta zero.',
    { chosenPolicy, rejectedPolicy, chosenReference, rejectedReference, beta }, { dPolicy, dReference, delta, margin });
  const negMargin = finite(-margin, 'negative margin'), absMargin = finite(Math.abs(margin), 'absolute margin');
  const expArgument = finite(-absMargin, 'stable exponential argument');
  trace.add(`${prefix}_stability`, 'Prepare one bounded exponential argument', 'negMargin=-margin; absMargin=abs(margin); expArgument=-absMargin',
    'The stable exponential argument is between -28 and zero. At either signed margin zero, abs returns positive zero and its negation is negative zero. The same exponential will feed both probabilities and the loss.',
    { margin }, { negMargin, absMargin, expArgument });
  const t = native('stable_exp', 'exp', expArgument);
  const denominator = finite(1 + t, 'stable denominator');
  trace.add(`${prefix}_denominator`, 'Add the shared stable denominator', 'denominator=1+t',
    'Keep this actual rounded addition for both direct ratios. No second exponential is evaluated for a negative margin.', { one: 1, t }, { denominator });
  const probability = finite(margin >= 0 ? 1 / denominator : t / denominator, 'pairwise preference probability');
  const complement = finite(margin >= 0 ? t / denominator : 1 / denominator, 'direct complement probability');
  trace.add(`${prefix}_sigmoids`, 'Compute both logistic probabilities by direct division', 'if margin>=0: probability=1/denominator; complement=t/denominator; else: probability=t/denominator; complement=1/denominator',
    'Probability is sigmoid(margin), not the raw policy probability of the chosen response. Complement is sigmoid(-margin), computed directly rather than by subtracting probability from one. Either signed zero uses the nonnegative branch.',
    { margin, t, denominator, one: 1 }, { probability, complement });
  const logPart = native('log1p', 'log1p', t);
  const positivePart = finite(Math.max(0, negMargin), 'nonnegative loss part');
  const loss = finite(positivePart + logPart, 'preference loss');
  trace.add(`${prefix}_loss`, 'Add the two stable parts of the pairwise logistic loss', 'positivePart=max(+0,negMargin); loss=positivePart+logPart',
    'This equals log(1+exp(-margin)) in real arithmetic. The maximum chooses positive zero at either zero tie. There is one pair, no hidden batch average and no optimizer update.',
    { positiveZero: 0, negMargin, logPart }, { positivePart, loss });
  const negativeBeta = finite(-beta, 'negative beta'), negativeDelta = finite(-delta, 'negative delta');
  const minus = finite(negativeBeta * complement, 'chosen policy formal gradient');
  const plus = finite(beta * complement, 'rejected policy formal gradient');
  const betaFormal = finite(negativeDelta * complement, 'beta formal gradient');
  trace.add(`${prefix}_gradient_products`, 'Apply the chain rule to the saved direct complement', 'negativeBeta=-beta; negativeDelta=-delta; minus=negativeBeta*complement; plus=beta*complement; betaFormal=negativeDelta*complement',
    'The real derivative of loss with respect to margin is -complement. Compute both signed beta products separately and retain beta sensitivity even when beta is frozen or zero. These are rounded evaluations of real partial derivatives, not derivatives of rounding.',
    { beta, delta, complement }, { negativeBeta, negativeDelta, minus, plus, betaFormal });
  const formalGradient = preferred === 0 ? [minus, plus, plus, minus, betaFormal] : [plus, minus, minus, plus, betaFormal];
  trace.add(`${prefix}_formal`, 'Map all five formal partials back to raw coordinate order', 'preferred==0?[minus,plus,plus,minus,betaFormal]:[plus,minus,minus,plus,betaFormal]',
    'Coordinate order is policyA, policyB, referenceA, referenceB, beta. Reference derivatives copy the actual opposite policy products. Preferred is discrete and has no derivative; holding the other inputs fixed still defines formal reference and beta sensitivities.',
    { preferred, minus, plus, betaFormal },
    { policyA: formalGradient[0], policyB: formalGradient[1], referenceA: formalGradient[2], referenceB: formalGradient[3], beta: formalGradient[4] });
  const mask = [1, 1, 0, 0, 0], effectiveGradient: number[] = [];
  const maskInputs: Record<string, number> = { positiveZero: 0 }, maskOutputs: Record<string, number> = {};
  for (let coordinate = 0; coordinate < 5; coordinate++) {
    const formal = formalGradient[coordinate], enabled = mask[coordinate], effective = enabled === 1 ? formal : 0;
    effectiveGradient.push(effective); maskInputs[`formal${coordinate}`] = formal; maskInputs[`enabled${coordinate}`] = enabled; maskOutputs[`effective${coordinate}`] = effective;
  }
  trace.add(`${prefix}_mask`, 'Select policy sensitivities and explicit frozen positive zeros', 'effective_i=enabled_i==1?formal_i:+0; mask=[1,1,0,0,0]',
    'Enabled policy entries copy their formal words, including signed zeros. Frozen reference and beta entries are explicit positive zeros, not products with zero. Freezing does not reset reference scores, erase formal derivatives or perform an update.', maskInputs, maskOutputs);
  const maskTensor = tensor(`${prefix}_Mask`, [5], ['Coordinate'], mask, 'Actual selectors [1,1,0,0,0] in policyA,policyB,referenceA,referenceB,beta order; all entries are integer VALUE roles.');
  maskTensor.dtype = 'int32'; maskTensor.precision = 0;
  const tensors = [
    tensor(`${prefix}_Raw`, [6], ['RawField'], [policyA, policyB, referenceA, referenceB, preferred, beta], 'Actual raw fields policyA,policyB,referenceA,referenceB,preferred,beta; preferred is an integer VALUE selector, all other entries preserve floating WORDs.'),
    tensor(`${prefix}_Probabilities`, [2, 2], ['Model', 'Response'], [policyProbabilityA, policyProbabilityB, referenceProbabilityA, referenceProbabilityB], 'Actual four native raw exp results in policy then reference, A then B order; no pair renormalization.'),
    tensor(`${prefix}_Masses`, [2, 2], ['Model', 'MassField'], [policySum, policyRemaining, referenceSum, referenceRemaining], 'Actual saved pair sum and remaining mass for policy then reference; remaining=1-sum from each actual sum.'),
    tensor(`${prefix}_Selected`, [2, 2], ['Model', 'PreferenceRole'], [chosenPolicy, rejectedPolicy, chosenReference, rejectedReference], 'Exact chosen then rejected raw log-probability copies, policy then reference; selection uses the discrete authored label.'),
    tensor(`${prefix}_Relative`, [4], ['RelativeField'], [dPolicy, dReference, delta, margin], 'Actual saved dPolicy,dReference,delta,margin in dependency order; margin=beta*delta even for signed-zero beta.'),
    tensor(`${prefix}_Stable`, [10], ['StableField'], [negMargin, absMargin, expArgument, t, denominator, probability, complement, logPart, positivePart, loss], 'Actual negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss; one shared stable exp and one log1p.'),
    tensor(`${prefix}_GradientProducts`, [5], ['GradientProductField'], [negativeBeta, negativeDelta, minus, plus, betaFormal], 'Actual saved negativeBeta,negativeDelta,minus,plus,betaFormal; reference formal partials later copy the actual plus/minus words.'),
    tensor(`${prefix}_FormalGradient`, [5], ['Coordinate'], formalGradient, 'Actual five formal partials in policyA,policyB,referenceA,referenceB,beta order, including signed-zero words and frozen-coordinate sensitivities.'),
    tensor(`${prefix}_EffectiveGradient`, [5], ['Coordinate'], effectiveGradient, 'Actual selected formal policy copies followed by three explicit floating positive zeros; no optimizer or parameter update is performed.'),
    maskTensor,
    tensor(`${prefix}_Elementary`, [6, 2], ['NativeCall', 'NativeField'], elementary.flatMap(record => [record.input, record.output]), 'Actual native argument and returned value for each distinct raw policyA,policyB,referenceA,referenceB exp, then stable exp and log1p occurrence; IDs and kinds accompany this table in root texts.'),
  ];
  return snapshot({ state, loss, margin, probability, complement, formalGradient, effectiveGradient, mask, elementary, tensors });
}
