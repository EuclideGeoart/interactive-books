import { NumericalFault, type NumericalResult } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { rubricState, rubricTrace, evaluateRubric } from './rubric';

type RubricResult = (Extract<NumericalResult, { status: 'defined' }> & { texts: Record<string, string | string[]> })
  | Extract<NumericalResult, { status: 'unavailable' }>;
export const DEFAULT_IV58 = Object.freeze({ scoreA00: 2, scoreA01: 0, scoreA10: 1, scoreA11: 2, scoreB00: 0, scoreB01: 2, scoreB10: 2, scoreB11: 1, w: 0.75, tau: 1.25 });

export function deriveIV58(value: unknown): RubricResult {
  try {
    const raw = rubricState(value), trace = rubricTrace();
    trace.add('setup', 'Set up two authored responses and a fictional rating matrix', 'raw=[scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau]; responses=2; annotators=2; criteria=2',
      'The same short-break prompt and responses as IV57 receive invented clarity and context-fit ratings from two fictional annotators. Keep every raw numeric word, then evaluate the rubric without running or updating a model.',
      { ...raw }, { ...raw, responseCount: 2, annotatorCount: 2, criterionCount: 2, rawInputCount: 10 });
    const evaluated = evaluateRubric(raw, trace, 'rubric'), tensors = evaluated.tensors;
    const meanScoreA = evaluated.means[0], meanScoreB = evaluated.means[1], meanRank = evaluated.ranks[2];
    const annotatorAgreementCategory = trace.steps.find(step => step.id === 'rubric_agreement')!.outputs.annotatorAgreementCategory;
    const work = {
      complementSubtractions: 1, scoreMultiplications: 8, scoreAdditions: 4,
      responseMeanAdditions: 2, responseMeanDivisions: 2, criterionMeanAdditions: 4, criterionMeanDivisions: 4,
      rankDecisions: 3, agreementClassifications: 1, thresholdComparisons: 6,
      criterionDifferenceSubtractions: 4, criterionAbsoluteValues: 4, aggregateDifferenceSubtractions: 2, aggregateAbsoluteValues: 2,
      weightGradientSubtractions: 4, meanGradientAdditions: 2, meanGradientDivisions: 2,
      nativeElementaryCalls: 0, modelRuns: 0, optimizerSteps: 0, frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Report saved response means, mean rank and annotator ranking category', 'meanScoreA=means[0]; meanScoreB=means[1]; meanRank=ranks[2]; annotatorAgreementCategory=savedAgreementCategory',
      'All four summaries copy the complete saved evaluation. A mean rank is separate from agreement between the two annotators. Source counts describe the declared calculation, not measurements of hardware, reliability, training or safety.',
      { meanA: evaluated.means[0], meanB: evaluated.means[1], rank: evaluated.ranks[2], savedAgreementCategory: annotatorAgreementCategory },
      { meanScoreA, meanScoreB, meanRank, annotatorAgreementCategory, ...work });
    const agreementCategoryLabels = ['both tie', 'opposite strict orders', 'one tie and one strict order', 'same strict order'];
    const texts: Record<string, string | string[]> = {
      prompt: 'Suggest a short break',
      responseLabels: ['A', 'B'],
      responseTexts: ['Stretch your arms for a moment', 'Look away from your screen for a moment'],
      annotatorLabels: ['Fictional annotator 0', 'Fictional annotator 1'],
      criterionLabels: ['Clarity', 'Context fit'],
      contextPolicy: 'The prompt and both responses are authored examples shared with IV57. Eight editable integer ratings belong to two fictional annotators and two invented criteria. They are not observed model outputs, human-study data, probabilities or validated safety labels.',
      inputPolicy: 'Provide exactly ten own data fields on an ordinary or null-prototype object. Check all descriptors, then all ten actual finite numbers, then all eight integer score domains [0,2], w in [0,1] and tau in [0,2], in raw order. No coercion, clipping, accessors, partial defaults or skipped zero-weight criteria. Every numeric raw copy retains its word, including score, w and tau negative zeros.',
      shapePolicy: 'Raw ratings use response A/B, annotator0/1, criterion clarity/contextFit row-major order. Products are [Response=2,Annotator=2,ProductField=2]; weighted scores [Response=2,Annotator=2]; response means [Response=2]; criterion tables [Response=2,Criterion=2]. Three comparisons are annotator0,annotator1,mean. Six threshold and score-sensitivity targets are A0,A1,B0,B1,meanA,meanB. No token, batch, model or parameter axis is implied.',
      scorePolicy: 'Save complement=1-w once. For A0,A1,B0,B1, compute product0=w*score0, product1=complement*score1, then score=product0+product1, in that order. Both products execute at w zero or one. Reuse the actual complement and products; do not simplify a row or renormalize the weights.',
      meanPolicy: 'For A then B, add the two saved annotator scores and divide by positive two. Next, for A clarity,A context fit,B clarity,B context fit, add the two raw annotator ratings and divide by positive two. These criterion means are unweighted views of the same matrix; no second weighting or hidden mean is applied.',
      rankPolicy: 'Compare the actual stored A and B operands for annotator0,annotator1 and the response means: +1 means A higher,0 tie,-1 B higher. No epsilon or ideal-score gap replaces the comparison. Agreement category0 means both tie,1 opposite strict orders,2 one tie and one strict order,3 the same strict order. Only the two annotator ranks define that category; the mean rank remains separate.',
      thresholdPolicy: 'The six flags compare actual A0,A1,B0,B1,meanA,meanB scores against tau with inclusive >=. Equality passes. They describe this chosen rubric threshold, not truth, calibrated confidence or safety. No pass counts or rates are computed, and ranks and thresholds have no claimed derivative.',
      disagreementPolicy: 'For each response and criterion subtract raw annotator1 from raw annotator0, then take the absolute value. Separately subtract their saved weighted scores, then take that absolute value. Criterion differences can cancel during aggregation: a small aggregate disagreement need not mean agreement on clarity or context fit, and neither measure identifies a correct annotator.',
      gradientPolicy: 'Hold all eight rating words fixed. Four formal derivatives of the real affine scores with respect to w are score0-score1 in A0,A1,B0,B1 order. Add each response pair of saved derivatives and divide by positive two for meanA and meanB. These six sensitivities are not derivatives of binary64 rounding, integer rating choices, tau, ranks, pass flags or absolute-value kinks. No optimizer or model update is performed.',
      zeroPolicy: 'All ten raw numbers, state fields, operands and copies use WORD comparison, including score negative zero admitted by integer VALUE membership. Arithmetic keeps its actual signs: 1-(-0) gives positive one, multiplication and division can preserve negative zero, opposite-zero addition gives positive zero, and abs gives positive zero. Rank codes, flags, categories, counts and indices use VALUE. Display rounding or ordinary JSON conversion of -0 to0 cannot establish a word-preserving capture.',
      numericPolicy: 'Each stated arithmetic primitive is a separate finite binary64 round-to-nearest ties-to-even operation, with no contraction or reassociation. Save actual inputs and outputs once on both sides of each factory frame. Observers are trusted structurally, not branded. There are no exp, log, native elementary-function admission tolerances, hidden model calls or sampled observations. Display precision never feeds computation.',
      boundsPolicy: 'With admitted ratings0,1,2, the actual rounded complement lies in [0,1] and exact w+complement lies in [1-2^-54,1+2^-54], which rounds to1. Multiplication by2 is exact here, so monotonicity bounds every actual weighted score and mean in [0,2]. Criterion means lie in {0,0.5,1,1.5,2}, and disagreement magnitudes are at most2. These are bounds, not permission to replace literal operations or clamp an output.',
      counterexamplePolicy: 'For unchanged default ratings, let u=2^-55 and w=1/8+3u. The saved complement is7/8-4u, and actual A1 is15/8-8u, whereas simplifying to RN(2-w) gives15/8. At w=1/2-2^-54, the complement rounds to1/2: annotator0 ranks B, annotator1 ties and both means round to5/4. Real formulas alone therefore cannot determine binary64 ranks near a tie.',
      diagnosticPolicy: 'The prior score-only centered-difference claim is restricted to exactly all ten default raw words, w=3/4 and h=2^-10, for all six targets A0,A1,B0,B1,meanA,meanB together. Verify the whole actual central record first, then complete fresh v3Plus/v3Minus helper records, traces, tensors, nine unchanged raw words, actual endpoints and quotients before a zero verdict. Plus A1 fails tau while minus and central A1 pass, central at equality. This is a score sensitivity, never a decision gradient or a zero-budget claim for other states.',
      computePolicy: 'Counts describe the declared scalar graph, three rank decisions, one agreement classification and six threshold comparisons. Frames include setup and finish, and tensorCount includes every pure-helper tensor. There is no total tensor-count cap, native call, model run or optimizer step. Snapshot and alias storage copies are not arithmetic work or hardware measurements. No pass count is hidden in the interface.',
      limitsPolicy: 'The IV57 training objective and this rubric proxy are different quantities: rubric ratings are neither log-probabilities nor losses. A lower objective does not imply higher rubric scores or safer behavior. Changing weights can reverse a ranking without changing response text; choosing weights or thresholds after viewing examples can overfit this proxy, as in III35. Two invented responses and annotators are no held-out population, empirical agreement study or alignment guarantee. Mathematical record consistency does not authenticate physical execution or rubric validity.',
      provenance: 'Self-authored fixed prompt, two benign responses, fictional annotators, clarity/context-fit criteria and editable integer scores. The chapter evaluates a transparent rubric and its limits without running a model, measuring behavior, training or certifying safety. Runtime validation remains deferred under the FluxGeo hold.',
      rawFields: ['scoreA00', 'scoreA01', 'scoreA10', 'scoreA11', 'scoreB00', 'scoreB01', 'scoreB10', 'scoreB11', 'w', 'tau'],
      responseKeys: ['A', 'B'],
      annotatorKeys: ['0', '1'],
      criterionKeys: ['clarity', 'contextFit'],
      productFields: ['product0', 'product1'],
      comparisonKeys: ['annotator0', 'annotator1', 'mean'],
      thresholdTargetKeys: ['A0', 'A1', 'B0', 'B1', 'meanA', 'meanB'],
      scoreTargetKeys: ['A0', 'A1', 'B0', 'B1', 'meanA', 'meanB'],
      rankLabels: ['B (-1)', 'Tie (0)', 'A (+1)'],
      agreementCategoryLabels,
      rankResults: evaluated.ranks.map(rank => rank === 1 ? 'A' : rank === -1 ? 'B' : 'tie'),
      agreementCategory: agreementCategoryLabels[annotatorAgreementCategory],
      passResults: evaluated.passes.map(pass => pass === 1 ? 'pass' : 'fail'),
      integerValuePolicy: 'Only rubric_Ranks and rubric_Passes use int32 precision0; all other tensors use float64 precision8 and every numeric cell is WORD, including all ten rubric_Raw cells. In trace operands, rank0/rank1 and finish rank/savedAgreementCategory are VALUE; every other helper input is WORD. Trace rank, pass, category, setup counts and finish work-count outputs are VALUE; all raw, arithmetic, gradient and mean-summary outputs are WORD. The four primary summaries are WORD,WORD,VALUE,VALUE. Aliases retain their source roles. Exact ordered keys, IDs, labels, equations, explanations, axes, provenance and text require structured/string equality.',
    };
    const outputs: Record<string, number> = { meanScoreA, meanScoreB, meanRank, annotatorAgreementCategory };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV58 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
