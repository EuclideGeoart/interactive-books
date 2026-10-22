import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { preferenceState, preferenceTrace, evaluatePreference } from './preference';

export const DEFAULT_IV57 = Object.freeze({ policyA: -2, policyB: -2, referenceA: -2, referenceB: -2, preferred: 0, beta: 1 });

export function deriveIV57(value: unknown): TextResult {
  try {
    const raw = preferenceState(value), trace = preferenceTrace();
    trace.add('setup', 'Set up one authored preference pair and a fixed reference comparison', 'raw=[policyA,policyB,referenceA,referenceB,preferred,beta]; mask=[1,1,0,0,0]; optimizerSteps=0',
      'The prompt and both responses are authored examples. Four independent log-probability inputs represent policy and reference scores for A and B; a discrete label chooses their comparison order. Evaluate the objective and sensitivities without updating any model or renormalizing this pair.',
      { ...raw }, { ...raw, pairCount: 1, responseCount: 2, differentiableCoordinates: 5, policyCoordinates: 2, frozenCoordinates: 3, optimizerSteps: 0 });
    const evaluated = evaluatePreference(raw, trace, 'pair'), tensors = evaluated.tensors;
    const preferenceLoss = evaluated.loss, relativeMargin = evaluated.margin, pairwisePreferenceProbability = evaluated.probability;
    const policyChosenGradient = evaluated.formalGradient[raw.preferred === 0 ? 0 : 1];
    const work = {
      rawExponentialCalls: 4, stableExponentialCalls: 1, exponentialCalls: 5, log1pCalls: 1,
      pairSumAdditions: 2, remainingMassSubtractions: 2, logDifferenceSubtractions: 2, relativeSubtractions: 1, marginMultiplications: 1,
      marginNegations: 1, absoluteValues: 1, stableArgumentNegations: 1, denominatorAdditions: 1, probabilityDivisions: 2,
      lossMaxSelections: 1, lossAdditions: 1, gradientNegations: 2, gradientMultiplications: 3,
      chosenRejectedCopies: 4, formalCoordinateCopies: 5, effectiveCoordinateSelections: 5, enabledGradientCopies: 2, frozenPositiveZeros: 3,
      elementaryOccurrences: evaluated.elementary.length, frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Report the same saved loss, relative margin and chosen-policy sensitivity', 'preferenceLoss=pair.loss; relativeMargin=pair.margin; pairwisePreferenceProbability=pair.probability; policyChosenGradient=pair.formalGradient[preferred==0?0:1]',
      'These four summaries copy the complete evaluated pair. A lower loss means a more favorable labeled policy-versus-reference comparison under this objective. It establishes neither factual correctness nor safety. Counts describe the declared source operations, not measured time, memory, training or backend accuracy.',
      { loss: evaluated.loss, margin: evaluated.margin, probability: evaluated.probability, preferred: raw.preferred, chosenGradient: policyChosenGradient },
      { preferenceLoss, relativeMargin, pairwisePreferenceProbability, policyChosenGradient, ...work });
    const texts: Record<string, string | string[]> = {
      prompt: 'Suggest a short break',
      responseLabels: ['A', 'B'],
      responseTexts: ['Stretch your arms for a moment', 'Look away from your screen for a moment'],
      labelPolicy: 'Preferred zero chooses A and one chooses B. These are author-written responses and an illustrative editable ranking, not model outputs, measured human-study preferences, objective truth or a safety judgment. Numeric ranking scores and ties are outside this strict-label example.',
      inputPolicy: 'Provide exactly six own data fields on an ordinary or null-prototype object. Check all descriptors, then all six actual finite numbers, then domains in raw order. Four log-probabilities lie in [-8,-1], preferred is numeric0or1, beta lies in [0,2] including negative zero. No coercion, clipping, getters or partial default filling.',
      shapePolicy: 'One prompt-response pair has scalar log-probabilities, margin, logistic probabilities and loss. Raw log-probabilities form [Model=2,Response=2] in policy/reference then A/B order. The five derivative coordinates are policyA,policyB,referenceA,referenceB,beta. There is no token, batch, hidden mean or parameter axis; preferred has no derivative.',
      probabilityPolicy: 'Exponentiate each of the four raw log-probabilities separately. Add the policy pair and reference pair, then compute each remaining mass as1-sum. Positive remaining mass belongs to unspecified other outcomes. Never divide by the two-response sum: the pair is not a complete modeled distribution.',
      relativePolicy: 'Copy chosen and rejected log-probabilities by the label. Compute dPolicy=chosenPolicy-rejectedPolicy, dReference=chosenReference-rejectedReference, delta=dPolicy-dReference and margin=beta*delta, in that order. The reference subtracts its own preference rather than supplying a target probability.',
      objectivePolicy: 'Compute negMargin=-margin, absMargin=abs(margin), expArgument=-absMargin, t=exp(expArgument), denominator=1+t. If margin>=0, probability=1/denominator then complement=t/denominator; otherwise probability=t/denominator then complement=1/denominator. Next compute logPart=log1p(t), positivePart=max(+0,negMargin), loss=positivePart+logPart. Complement is never1-probability.',
      gradientPolicy: 'The smooth real loss has margin derivative -complement. Compute negativeBeta=-beta, negativeDelta=-delta, minus=negativeBeta*complement, plus=beta*complement and betaFormal=negativeDelta*complement. For label0 map [minus,plus,plus,minus,betaFormal]; for label1 map [plus,minus,minus,plus,betaFormal]. Reference components are exact copies of the actual policy products.',
      effectivePolicy: 'All five formal partials describe independently varied coordinates with the other inputs held fixed. Select mask[1,1,0,0,0]: policy entries copy their formal values; frozen reference and beta entries are explicit floating positive zeros. Frozen does not mean a zero formal derivative or reset reference scores. No update or optimizer is run.',
      zeroPolicy: 'Beta positive or negative zero still evaluates all five exp calls, the log1p call and every declared arithmetic operation. Both signed margin zeros use the nonnegative branch; abs gives positive zero, expArgument negative zero, and max(+0,negMargin) positive zero. Preserve every raw/arithmetic/copy word; at default delta positive zero gives betaFormal negative zero. Frozen effective zeros are positive zero.',
      betaPolicy: 'At beta zero the real loss is ln2 and policy/reference gradient magnitudes are zero, but formal beta sensitivity is -delta/2 and can be nonzero. Increasing beta decreases real loss when delta>0 and increases it when delta<0. A smaller objective value alone does not establish better response quality.',
      limitsPolicy: 'The real margin stays in [-28,28]. The stable exponential cannot overflow or underflow in that interval, while other small-beta products may round to signed zero. Log-probability coordinates are editable sensitivities, not already network-logit or neural-parameter gradients; normalized model constraints need an additional chain rule.',
      numericPolicy: 'Each stated arithmetic primitive is a separate finite binary64 operation with round-to-nearest ties-to-even, no contraction or reassociation. Save the actual native exp/log1p arguments and results in six distinct frames before independent assessment. Display precision never feeds computation; formal gradients evaluate the smooth real chain rule at stored values, not derivatives of the rounding map.',
      admissionPolicy: 'A separate authority may admit each producer own native words within four ordered finite binary64 word steps of an independently proved correctly rounded reference. Exp at either signed zero requires the exact positive-one word. Then exact-RN replay binds all arithmetic and copies. This per-call policy is not a whole-gradient tolerance, cross-language word equality or physical runtime provenance proof; unresolved reference enclosures fail closed.',
      diagnosticPolicy: 'The exact-zero centered-difference proof is restricted to all four raw log-probabilities WORD-2, preferred VALUE0, beta WORD+1, policy coordinate0or1 and h WORD2^-10. Verify the complete actual central record, both complete actual endpoint helpers, every native occurrence, paired stable-exp/log1p argument and result words, the common-logPart binade and all exact loss-difference/quotient/gradient words before any zero verdict. Any failed premise fails closed; no other state or coordinate inherits this claim.',
      computePolicy: 'Work counts describe one evaluation of the declared graph, including all four raw probability displays, one shared stable exponential, one log1p, all formal coordinates and all five effective selections. Copy counts cover the named selection/mapping stages, not serialization or snapshot storage. Frames include setup and finish; tensorCount includes every helper tensor. Counts are source bookkeeping, not timings or hardware evidence.',
      provenance: 'Self-authored fixed prompt, two benign responses, log-probability defaults and editable strict ranking. This chapter evaluates a transparent pairwise objective without training a model, measuring human preferences or certifying alignment. Runtime validation remains deferred under the FluxGeo hold.',
      rawFields: ['policyA', 'policyB', 'referenceA', 'referenceB', 'preferred', 'beta'],
      modelKeys: ['policy', 'reference'],
      responseKeys: ['A', 'B'],
      preferenceRoles: ['chosen', 'rejected'],
      coordinateKeys: ['policyA', 'policyB', 'referenceA', 'referenceB', 'beta'],
      massFields: ['sum', 'remaining'],
      relativeFields: ['dPolicy', 'dReference', 'delta', 'margin'],
      stableFields: ['negMargin', 'absMargin', 'expArgument', 't', 'denominator', 'probability', 'complement', 'logPart', 'positivePart', 'loss'],
      gradientProductFields: ['negativeBeta', 'negativeDelta', 'minus', 'plus', 'betaFormal'],
      elementaryFields: ['input', 'output'],
      elementaryIds: evaluated.elementary.map(record => record.id),
      elementaryKinds: evaluated.elementary.map(record => record.kind),
      integerValuePolicy: 'Preferred, masks, coordinate selectors, shapes, indices and work counts use VALUE comparison. In pair_Raw only preferred at index4 is VALUE; all other mixed-table entries are WORD. pair_Mask is int32 precision0. All other tensors are float64 precision8, with their true arithmetic/copy entries compared by WORD including signed zeros. Text, field order, IDs, kinds, axes and provenance require exact structured/string comparison.',
    };
    const outputs: Record<string, number> = { preferenceLoss, relativeMargin, pairwisePreferenceProbability, policyChosenGradient };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV57 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
