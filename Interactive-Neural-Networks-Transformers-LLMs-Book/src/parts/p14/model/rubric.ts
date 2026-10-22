import { finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';

export interface RubricState {
  scoreA00: number; scoreA01: number; scoreA10: number; scoreA11: number;
  scoreB00: number; scoreB01: number; scoreB10: number; scoreB11: number;
  w: number; tau: number;
}
// Observers are trusted structurally; this factory captures each operand once on both sides.
export interface RubricTrace {
  steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void;
}
export interface RubricEvaluation {
  state: RubricState; complement: number; products: number[]; scores: number[]; means: number[];
  criterionMeans: number[]; ranks: number[]; passes: number[];
  criterionDifference: number[]; criterionDisagreement: number[];
  aggregateDifference: number[]; aggregateDisagreement: number[]; weightGradient: number[]; tensors: TensorRecord[];
}
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
export function rubricState(value: unknown): RubricState {
  const names = ['scoreA00', 'scoreA01', 'scoreA10', 'scoreA11', 'scoreB00', 'scoreB01', 'scoreB10', 'scoreB11', 'w', 'tau'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid('state must have exactly scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau as own fields.');
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  const entries = descriptors.map((descriptor, i) => numeric(descriptor.value, names[i]));
  for (let i = 0; i < 8; i++) if (!Number.isInteger(entries[i]) || entries[i] < 0 || entries[i] > 2) invalid(`${names[i]} must be an integer between 0 and 2.`);
  const [scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau] = entries;
  if (w < 0 || w > 1) invalid('w must be between 0 and 1.');
  if (tau < 0 || tau > 2) invalid('tau must be between 0 and 2.');
  return snapshot({ scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau });
}
export function rubricTrace(): RubricTrace {
  const steps: StepRecord[] = [], ids = new Set<string>();
  return Object.freeze({ steps, add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    if (typeof id !== 'string' || !id || ids.has(id)) invalid('Trace IDs must be nonempty and unique.');
    const capturedInputs = Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, numeric(value, `${id}.inputs.${key}`)]));
    const capturedOutputs = Object.fromEntries(Object.entries(outputs).map(([key, value]) => [key, numeric(value, `${id}.outputs.${key}`)]));
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    steps.push(snapshot({ id, label, equation, explanation, inputs: capturedInputs, outputs: capturedOutputs })); ids.add(id);
  } });
}

export function evaluateRubric(value: unknown, trace: RubricTrace, prefix: string): RubricEvaluation {
  const state = rubricState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const { scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau } = state;
  const rawScores = [scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11];
  const rowKeys = ['A0', 'A1', 'B0', 'B1'], responseKeys = ['A', 'B'];
  const complement = finite(1 - w, 'rubric complement');
  trace.add(`${prefix}_complement`, 'Save the context-fit weight once', 'complement=1-w',
    'One actual rounded subtraction supplies every context-fit product. Do not reconstruct an ideal complement or simplify a later score.',
    { one: 1, w }, { complement });
  const products: number[] = [], scores: number[] = [];
  for (let row = 0; row < 4; row++) {
    const score0 = rawScores[2 * row], score1 = rawScores[2 * row + 1];
    const product0 = finite(w * score0, `${rowKeys[row]} clarity product`);
    const product1 = finite(complement * score1, `${rowKeys[row]} context-fit product`);
    const score = finite(product0 + product1, `${rowKeys[row]} weighted score`);
    products.push(product0, product1); scores.push(score);
    trace.add(`${prefix}_score_${rowKeys[row]}`, 'Combine two criterion ratings for one annotator', 'product0=w*score0; product1=complement*score1; score=product0+product1',
      'Compute both products, including at zero weights, then add their actual saved values. A rating is an invented rubric judgment, not a probability or observed model behavior.',
      { w, score0, complement, score1 }, { product0, product1, score });
  }
  const means: number[] = [];
  for (let response = 0; response < 2; response++) {
    const annotator0 = scores[2 * response], annotator1 = scores[2 * response + 1];
    const sum = finite(annotator0 + annotator1, `${responseKeys[response]} score sum`);
    const mean = finite(sum / 2, `${responseKeys[response]} mean score`);
    means.push(mean);
    trace.add(`${prefix}_mean_${responseKeys[response]}`, 'Average the two saved annotator scores', 'sum=annotator0+annotator1; mean=sum/2',
      'Each response mean divides its actual two-score sum by the literal positive two exactly once. A mean can conceal disagreement between annotators.',
      { annotator0, annotator1, two: 2 }, { sum, mean });
  }
  const criterionMeans: number[] = [];
  for (let response = 0; response < 2; response++) for (let criterion = 0; criterion < 2; criterion++) {
    const annotator0 = rawScores[4 * response + criterion], annotator1 = rawScores[4 * response + 2 + criterion];
    const sum = finite(annotator0 + annotator1, `${responseKeys[response]} criterion ${criterion} sum`);
    const mean = finite(sum / 2, `${responseKeys[response]} criterion ${criterion} mean`);
    criterionMeans.push(mean);
    trace.add(`${prefix}_criterionMean_${responseKeys[response]}${criterion}`, 'Keep one criterion visible across annotators', 'sum=annotator0+annotator1; mean=sum/2',
      'Average the two raw ratings for this response and criterion. Clarity is criterion zero and context fit is criterion one; no weight is applied again.',
      { annotator0, annotator1, two: 2 }, { sum, mean });
  }
  const ranks: number[] = [];
  for (let comparison = 0; comparison < 3; comparison++) {
    const scoreA = comparison < 2 ? scores[comparison] : means[0];
    const scoreB = comparison < 2 ? scores[comparison + 2] : means[1];
    const rank = scoreA > scoreB ? 1 : scoreA < scoreB ? -1 : 0;
    ranks.push(rank);
    trace.add(`${prefix}_rank_${comparison}`, 'Compare the actual saved A and B scores', 'rank=scoreA>scoreB?1:scoreA<scoreB?-1:0',
      'Comparisons zero and one use their annotator scores; comparison two uses response means. A tie is explicit, with no epsilon, ideal-gap shortcut or tie-to-A rule.',
      { scoreA, scoreB }, { rank });
  }
  const rank0 = ranks[0], rank1 = ranks[1];
  const annotatorAgreementCategory = rank0 === 0 && rank1 === 0 ? 0 : rank0 === 0 || rank1 === 0 ? 2 : rank0 === rank1 ? 3 : 1;
  trace.add(`${prefix}_agreement`, 'Distinguish ties from strict ranking agreement or reversal', 'category=bothTie?0:oneTie?2:sameStrict?3:1',
    'Category zero means both tie; one means opposite strict orders; two means one tie and one strict order; three means the same strict order. Only the two annotator ranks enter; the mean rank is separate.',
    { rank0, rank1 }, { annotatorAgreementCategory });
  const passes: number[] = [];
  const thresholdScores = [...scores, ...means], targetKeys = [...rowKeys, 'meanA', 'meanB'];
  for (let target = 0; target < 6; target++) {
    const score = thresholdScores[target], pass = score >= tau ? 1 : 0;
    passes.push(pass);
    trace.add(`${prefix}_pass_${targetKeys[target]}`, 'Apply the inclusive rubric threshold', 'pass=score>=tau?1:0',
      'Equality passes. This flag describes the chosen threshold for an authored rating matrix; it is neither a safety label nor a probability, and it has no claimed derivative.',
      { score, tau }, { pass });
  }
  const criterionDifference: number[] = [], criterionDisagreement: number[] = [];
  for (let response = 0; response < 2; response++) for (let criterion = 0; criterion < 2; criterion++) {
    const annotator0 = rawScores[4 * response + criterion], annotator1 = rawScores[4 * response + 2 + criterion];
    const difference = finite(annotator0 - annotator1, `${responseKeys[response]} criterion ${criterion} difference`);
    const disagreement = finite(Math.abs(difference), `${responseKeys[response]} criterion ${criterion} disagreement`);
    criterionDifference.push(difference); criterionDisagreement.push(disagreement);
    trace.add(`${prefix}_criterionDisagreement_${responseKeys[response]}${criterion}`, 'Measure disagreement before combining criteria', 'difference=annotator0-annotator1; disagreement=abs(difference)',
      'Subtract the raw annotator ratings in annotator-zero minus annotator-one order, then take the absolute value. This retains criterion-level disagreement that weighted aggregation can conceal.',
      { annotator0, annotator1 }, { difference, disagreement });
  }
  const aggregateDifference: number[] = [], aggregateDisagreement: number[] = [];
  for (let response = 0; response < 2; response++) {
    const annotator0 = scores[2 * response], annotator1 = scores[2 * response + 1];
    const difference = finite(annotator0 - annotator1, `${responseKeys[response]} aggregate difference`);
    const disagreement = finite(Math.abs(difference), `${responseKeys[response]} aggregate disagreement`);
    aggregateDifference.push(difference); aggregateDisagreement.push(disagreement);
    trace.add(`${prefix}_aggregateDisagreement_${responseKeys[response]}`, 'Measure disagreement after combining criteria', 'difference=annotator0-annotator1; disagreement=abs(difference)',
      'Use the actual saved weighted scores. Opposing criterion differences can cancel, so a small aggregate disagreement does not establish criterion agreement or annotator correctness.',
      { annotator0, annotator1 }, { difference, disagreement });
  }
  const weightGradient: number[] = [];
  for (let row = 0; row < 4; row++) {
    const score0 = rawScores[2 * row], score1 = rawScores[2 * row + 1];
    const gradient = finite(score0 - score1, `${rowKeys[row]} formal weight gradient`);
    weightGradient.push(gradient);
    trace.add(`${prefix}_weightGradient_${rowKeys[row]}`, 'Differentiate the real weighted score with respect to w', 'gradient=score0-score1',
      'Hold the integer ratings fixed. This is the formal derivative of the real affine score, not a derivative of the rounded complement, score labels, ranks or threshold decisions.',
      { score0, score1 }, { gradient });
  }
  for (let response = 0; response < 2; response++) {
    const annotator0 = weightGradient[2 * response], annotator1 = weightGradient[2 * response + 1];
    const sum = finite(annotator0 + annotator1, `${responseKeys[response]} weight-gradient sum`);
    const gradient = finite(sum / 2, `${responseKeys[response]} formal mean weight gradient`);
    weightGradient.push(gradient);
    trace.add(`${prefix}_weightGradient_mean${responseKeys[response]}`, 'Average the two formal score sensitivities', 'sum=annotator0+annotator1; gradient=sum/2',
      'Use the actual two stored formal derivatives in response order, add, then divide by positive two. No optimizer, model update or gradient of a discrete assessment is involved.',
      { annotator0, annotator1, two: 2 }, { sum, gradient });
  }
  const rankTensor = tensor(`${prefix}_Ranks`, [3], ['Comparison'], ranks, 'Actual three-way rank codes for annotator0,annotator1,mean; +1 A,0 tie,-1 B, all integer VALUE roles.');
  rankTensor.dtype = 'int32'; rankTensor.precision = 0;
  const passTensor = tensor(`${prefix}_Passes`, [6], ['ThresholdTarget'], passes, 'Actual inclusive threshold flags in A0,A1,B0,B1,meanA,meanB order; all integer VALUE roles.');
  passTensor.dtype = 'int32'; passTensor.precision = 0;
  const tensors = [
    tensor(`${prefix}_Raw`, [10], ['RawField'], [scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau], 'Actual ten raw numeric words in scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau order, including score negative zeros; integer admission does not normalize copies.'),
    tensor(`${prefix}_Complement`, [1], ['ComplementField'], [complement], 'Actual once-computed binary64 context-fit weight 1-w, reused by all four context-fit products.'),
    tensor(`${prefix}_Products`, [2, 2, 2], ['Response', 'Annotator', 'ProductField'], products, 'Actual product0=w*clarity then product1=complement*contextFit, in response A/B then annotator0/1 order; both products are evaluated even at zero weights.'),
    tensor(`${prefix}_Scores`, [2, 2], ['Response', 'Annotator'], scores, 'Actual saved sums product0+product1 in A0,A1,B0,B1 order; no algebraic score substitution.'),
    tensor(`${prefix}_Means`, [2], ['Response'], means, 'Actual saved two-annotator score sums divided by positive two, response A then B.'),
    tensor(`${prefix}_CriterionMeans`, [2, 2], ['Response', 'Criterion'], criterionMeans, 'Actual raw-rating sums divided by positive two in A clarity,A context fit,B clarity,B context fit order; no second weighting.'),
    rankTensor,
    passTensor,
    tensor(`${prefix}_CriterionDifference`, [2, 2], ['Response', 'Criterion'], criterionDifference, 'Actual signed raw-rating differences annotator0-annotator1 in A clarity,A context fit,B clarity,B context fit order.'),
    tensor(`${prefix}_CriterionDisagreement`, [2, 2], ['Response', 'Criterion'], criterionDisagreement, 'Actual absolute values of the four saved criterion differences in response then criterion order; abs of either signed zero is positive zero.'),
    tensor(`${prefix}_AggregateDifference`, [2], ['Response'], aggregateDifference, 'Actual signed weighted-score differences annotator0-annotator1, response A then B; criterion cancellation can reduce these differences.'),
    tensor(`${prefix}_AggregateDisagreement`, [2], ['Response'], aggregateDisagreement, 'Actual absolute values of the two saved aggregate differences, response A then B; these do not replace criterion-level disagreement.'),
    tensor(`${prefix}_WeightGradient`, [6], ['ScoreTarget'], weightGradient, 'Actual formal real w derivatives in A0,A1,B0,B1,meanA,meanB order; four raw criterion differences then two stored-gradient means, all floating WORD roles.'),
  ];
  return snapshot({ state, complement, products, scores, means, criterionMeans, ranks, passes, criterionDifference, criterionDisagreement, aggregateDifference, aggregateDisagreement, weightGradient, tensors });
}
