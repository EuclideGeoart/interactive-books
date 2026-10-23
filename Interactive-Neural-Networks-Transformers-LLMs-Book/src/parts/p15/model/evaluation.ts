import { finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { DecoderTrace } from './decoder';
export { decoderTrace as reliabilityTrace } from './decoder';

export interface ReliabilityState {
  p0: number; p1: number; p2: number; p3: number; p4: number; p5: number;
  tau: number; m: number; blend: number;
}
export interface ReliabilityEvaluation {
  state: ReliabilityState; summary: Record<string, number>;
  tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
interface Row {
  id: number; label: number; labelOperand: number; baseP: number; exposed: number;
  effectiveP: number; prediction: number; correct: number; residual: number;
  square: number; absoluteResidual: number; squareUnderflow: number; bin: number;
}
const RAW_FIELDS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'tau', 'm', 'blend'];
const LABELS = [1, 0, 0, 1, 1, 0];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
export function reliabilityState(value: unknown): ReliabilityState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key))) invalid('state must have exactly p0, p1, p2, p3, p4, p5, tau, m, blend as own fields.');
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const captured: Record<string, number> = {};
  descriptors.forEach((descriptor, i) => {
    const word = descriptor!.value;
    if (typeof word !== 'number' || !Number.isFinite(word)) throw new NumericalFault('NONFINITE', `state.${RAW_FIELDS[i]} must be an actual finite number.`);
    captured[RAW_FIELDS[i]] = word;
  });
  for (const key of RAW_FIELDS) {
    const word = captured[key];
    if (key === 'm') {
      if (!Number.isInteger(word) || word < 0 || word > 6) invalid('m must be an integer from 0 to 6.');
    } else if (word < 0 || word > 1) invalid(`${key} must be between 0 and 1.`);
  }
  captured.m = captured.m === 0 ? 0 : captured.m;
  return snapshot(captured as unknown as ReliabilityState);
}
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance);
  record.dtype = 'int32'; record.precision = 0; return record;
}

export function evaluateReliability(value: unknown, trace: DecoderTrace, prefix: string): ReliabilityEvaluation {
  const state = reliabilityState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const raw = state as unknown as Record<string, number>;
  const rows: Row[] = [], exposureWords: number[] = [];
  const summary: Record<string, number> = {};
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS],
    prompts: ['2+2', '2+3', '3+3', '3+4', '4+4', '4+5'],
    candidates: ['4', '6', '7', '7', '8', '10'],
    correctAnswers: ['4', '5', '6', '7', '8', '9'],
    rubric: 'For every item, the supplied candidate must equal the exact correct integer for the disclosed addition.',
    rowWordFields: ['baseP', 'labelOperand', 'effectiveP', 'tau', 'residual', 'square', 'absoluteResidual'],
    rowDecisionFields: ['id', 'label', 'exposed', 'prediction', 'correct', 'squareUnderflow', 'bin'],
    exposureFields: ['labelOperand', 'delta', 'taint', 'effectiveP'],
    countFields: ['n', 'correct', 'TP', 'FN', 'FP', 'TN', 'predictedPositive', 'actualPositive', 'squareUnderflowCount', 'contributionUnderflowCount'],
    statisticFields: ['SSE', 'maxAbsoluteResidual'],
    binSumFields: ['sumP', 'sumY'],
    binMetricFields: ['meanP', 'observedFraction', 'signedGap', 'absoluteGap', 'weight', 'contribution'],
    calibrationFields: ['calibrationGap', 'maxAbsoluteBinGap'],
    looScoreFields: ['SSE', 'accuracy', 'brier'],
    looCountFields: ['n', 'correct'],
    endpointFields: ['accuracyMin', 'accuracyMax', 'brierMin', 'brierMax'],
    cohortOrder: ['full', 'clean'], binLabels: ['[0,0.5)', '[0.5,1]'],
    inputPolicy: 'Exact own-data raw9 on a plain/null-prototype record: acquire all descriptors, inspect all descriptors, check all finite numbers, check domains in raw order, then ASCII prefix. No coercion, default merging, clipping, accessor execution or inactive-blend bypass. Only m is VALUE and normalizes either zero sign to integer0.',
    exposurePolicy: 'Exposure means original id<m in fictional preparation material. Exposed rows separately subtract labelOperand-baseP, multiply blend*delta, then add baseP+taint, even at blend0 or1. Unexposed rows copy the base word and omit all three branch results with a saved reason.',
    metricPolicy: 'FULL IDs0..5 and CLEAN IDs m..5 reuse the same captured rows. Fresh ascending-ID +0 SSE folds and integer counts precede accuracy=correct/n and one-probability binary Brier=SSE/n. Precision=TP/(TP+FP); recall=TP/(TP+FN). Omit every zero-denominator metric with its saved availability reason.',
    calibrationPolicy: 'Fixed class1 bins [0,0.5),[0.5,1], independent of tau. Fresh ascending-ID +0 sumP and sumY; separately divide each by bin count, subtract actual means, take abs, divide bin count by cohort count, multiply weight*absoluteGap, then fold occupied contributions in low/high order from +0. Empty-bin means and products do not exist.',
    deletionPolicy: 'For n>=2 omit each retained original ID ascending, freshly fold the other captured squares and correctness ascending, then divide by n-1. Never subtract an omitted square from a rounded total or alter forecasts. Strict endpoint improvements preserve the first omission ID on ties; endpoint words copy actual saved scores. These are descriptive deletion ranges, not confidence intervals.',
    zeroPolicy: 'All float inputs, label operands, arithmetic, partials, metrics, boundaries and copies are WORD including -0. IDs, labels, exposure/prediction/correct/bin/underflow flags and counts are VALUE. abs(-0)=+0. Exposed blend0 need not preserve a base -0; unexposed copies do. Display precision never changes comparisons or arithmetic.',
    underflowPolicy: 'A nonzero residual whose square rounds to zero retains its residual, absolute residual and flag. Occupied-bin weight and absolute gap whose product rounds to zero retain the gap and contribution-underflow flag. Preserve maxima and counts; rounded Brier0 or calibration0 does not certify exact identity or reliability.',
    provenance: 'Six self-authored arithmetic prompt/candidate/rubric items and hand-set class1 forecasts. No generated answer, model call, training, IID sample, real overlap detector or measured benchmark. Cleaning changes cohort membership, not a causal estimate of contamination.',
    limitsPolicy: 'No elementary native, clock, numerical derivative, training, fitting or random draw. Scores describe this curated table only. Calibration, accuracy, forecast error and population reliability are different questions. All runtime validation remains deferred under the FluxGeo hold.',
  };
  trace.add(`${prefix}_raw`, 'Capture the complete evaluation state', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]',
    'All nine fields have passed descriptors, finite checks and domains before this record or any exposure branch. Preserve eight float words; m is a normalized discrete count.',
    { ...state }, { ...state });
  for (let id = 0; id < 6; id++) {
    const label = LABELS[id], labelOperand = label === 0 ? 0 : 1, baseP = raw[`p${id}`], exposed = id < state.m ? 1 : 0;
    let effectiveP: number;
    if (exposed) {
      const delta = finite(labelOperand - baseP, 'exposure delta'), taint = finite(state.blend * delta, 'exposure taint');
      effectiveP = finite(baseP + taint, 'effective probability');
      exposureWords.push(labelOperand, delta, taint, effectiveP);
      texts[`row${id}ExposureAvailability`] = 'Defined: id<m; subtraction, multiplication and addition all executed.';
      trace.add(`${prefix}_exposure_${id}`, `Expose answer-key blend for item ${id}`, 'delta=labelOperand-baseP; taint=blend*delta; effectiveP=baseP+taint',
        'Three separate finite binary64 primitives execute in this order. Do not skip zero blend, copy the label at blend1, reassociate or contract the operations.',
        { id, labelOperand, baseP, blend: state.blend }, { delta, taint, effectiveP });
    } else {
      effectiveP = baseP;
      texts[`row${id}ExposureAvailability`] = 'Unavailable: id>=m; delta, taint and exposure addition did not execute. effectiveP copies baseP WORD.';
      trace.add(`${prefix}_copy_${id}`, `Copy unexposed forecast for item ${id}`, 'effectiveP=baseP WORD copy',
        'The exposure branch is absent. No delta, taint or exposure-addition result is manufactured, including at blend0.',
        { id, baseP }, { effectiveP });
    }
    const prediction = effectiveP >= state.tau ? 1 : 0, correct = prediction === label ? 1 : 0;
    const residual = finite(effectiveP - labelOperand, 'row residual'), square = finite(residual * residual, 'row squared error');
    const absoluteResidual = finite(Math.abs(residual), 'absolute residual'), squareUnderflow = residual !== 0 && square === 0 ? 1 : 0;
    const bin = effectiveP < 0.5 ? 0 : 1;
    trace.add(`${prefix}_row_${id}`, `Score saved forecast for item ${id}`, 'prediction=(effectiveP>=tau); correct=(prediction===label); residual=effectiveP-labelOperand; square=residual*residual; absoluteResidual=abs(residual); bin=(effectiveP<0.5?0:1)',
      'Use represented inclusive threshold ties and fixed probability bins. A nonzero residual with rounded square0 remains visible through its underflow flag; no epsilon or display rounding is used.',
      { id, label, labelOperand, effectiveP, tau: state.tau }, { prediction, correct, residual, square, absoluteResidual, squareUnderflow, bin });
    rows.push({ id, label, labelOperand, baseP, exposed, effectiveP, prediction, correct, residual, square, absoluteResidual, squareUnderflow, bin });
  }
  const tensors: TensorRecord[] = [
    tensor(`${prefix}_Raw`, [9], ['RawField'], RAW_FIELDS.map(key => raw[key]), 'Captured raw9 in declared order; m is VALUE, all other cells WORD.'),
    integers(`${prefix}_Labels`, [6], ['Item'], [...LABELS], 'Fixed disclosed rubric labels in original ID order0..5.'),
    tensor(`${prefix}_Rows`, [6, 7], ['Item', 'RowWordField'], rows.flatMap(row => [row.baseP, row.labelOperand, row.effectiveP, state.tau, row.residual, row.square, row.absoluteResidual]), 'Actual saved baseP,labelOperand,effectiveP,tau,residual,square,absoluteResidual words per original item.'),
    integers(`${prefix}_RowDecisions`, [6, 7], ['Item', 'RowDecisionField'], rows.flatMap(row => [row.id, row.label, row.exposed, row.prediction, row.correct, row.squareUnderflow, row.bin]), 'Actual id,label,exposed,prediction,correct,squareUnderflow,bin VALUE fields per original item.'),
  ];
  if (state.m > 0) tensors.push(tensor(`${prefix}_Exposure`, [state.m, 4], ['ExposedItem', 'ExposureField'], exposureWords, 'Actually executed labelOperand,delta,taint,effectiveP words for exposed IDs0..m-1 only.'));
  texts.exposureTensorAvailability = state.m > 0 ? 'Defined: exposed branch words exist for IDs0..m-1.' : 'Unavailable: m=0; no exposure branch or exposure tensor exists.';
  for (const cohort of ['full', 'clean']) {
    const firstId = cohort === 'full' ? 0 : state.m, members = rows.filter(row => row.id >= firstId), n = members.length;
    const stem = `${prefix}_${cohort}`, title = cohort === 'full' ? 'Full cohort' : 'Clean cohort';
    texts[`${cohort}MemberIds`] = members.map(row => String(row.id));
    texts[`${cohort}MembershipAvailability`] = n > 0 ? 'Defined: retained original IDs in ascending order.' : 'Unavailable: no clean items remain; member tensor is omitted.';
    let count = 0, correct = 0, TP = 0, FN = 0, FP = 0, TN = 0, SSE = 0, maxAbsoluteResidual = 0, squareUnderflowCount = 0;
    let calibrationSum = 0, maxAbsoluteBinGap = 0, contributionUnderflowCount = 0;
    trace.add(`${stem}_start`, `${title}: fresh accumulators`, 'integer counts=0; SSE=+0; maxima=+0; calibrationSum=+0',
      'Start independent reductions from literal zeros. Empty cohorts retain these real count/sum initializers but have no means, rates, calibration score or deletion endpoints.',
      { firstId, sourceCount: 6 }, { n: count, correct, TP, FN, FP, TN, SSE, maxAbsoluteResidual, squareUnderflowCount, calibrationSum, maxAbsoluteBinGap, contributionUnderflowCount });
    for (const row of members) {
      const previous = { n: count, correct, TP, FN, FP, TN, SSE, maxAbsoluteResidual, squareUnderflowCount };
      count += 1; correct += row.correct;
      if (row.label === 1) { if (row.prediction === 1) TP += 1; else FN += 1; }
      else if (row.prediction === 1) FP += 1; else TN += 1;
      SSE = finite(previous.SSE + row.square, 'cohort SSE');
      if (row.absoluteResidual > maxAbsoluteResidual) maxAbsoluteResidual = row.absoluteResidual;
      squareUnderflowCount += row.squareUnderflow;
      trace.add(`${stem}_fold_${row.id}`, `${title}: retain item ${row.id}`, 'n=previousN+1; correct=previousCorrect+rowCorrect; increment one confusion cell; SSE=previousSSE+square; maxAbs=strict maximum',
        'Visit retained original IDs ascending. Counts are exact integer VALUE; the SSE addition and maximum copy retain actual WORDs. No excluded item contributes.',
        { id: row.id, label: row.label, prediction: row.prediction, rowCorrect: row.correct, square: row.square, absoluteResidual: row.absoluteResidual, squareUnderflow: row.squareUnderflow,
          previousN: previous.n, previousCorrect: previous.correct, previousTP: previous.TP, previousFN: previous.FN, previousFP: previous.FP, previousTN: previous.TN, previousSSE: previous.SSE, previousMaxAbsoluteResidual: previous.maxAbsoluteResidual, previousSquareUnderflowCount: previous.squareUnderflowCount },
        { n: count, correct, TP, FN, FP, TN, SSE, maxAbsoluteResidual, squareUnderflowCount });
    }
    const predictedPositive = TP + FP, actualPositive = TP + FN;
    const metrics: Record<string, number> = {};
    if (n > 0) { metrics.accuracy = finite(correct / n, 'accuracy'); metrics.brier = finite(SSE / n, 'Brier'); }
    if (predictedPositive > 0) metrics.precision = finite(TP / predictedPositive, 'precision');
    if (actualPositive > 0) metrics.recall = finite(TP / actualPositive, 'recall');
    texts[`${cohort}AccuracyAvailability`] = n > 0 ? 'Defined: correct/n with n>0.' : 'Unavailable: n=0; accuracy has no denominator.';
    texts[`${cohort}BrierAvailability`] = n > 0 ? 'Defined: SSE/n with n>0.' : 'Unavailable: n=0; Brier has no denominator.';
    texts[`${cohort}PrecisionAvailability`] = predictedPositive > 0 ? 'Defined: TP/(TP+FP) with predictedPositive>0.' : 'Unavailable: TP+FP=0; there are no predicted positives.';
    texts[`${cohort}RecallAvailability`] = actualPositive > 0 ? 'Defined: TP/(TP+FN) with actualPositive>0.' : 'Unavailable: TP+FN=0; there are no actual positives.';
    trace.add(`${stem}_metrics`, `${title}: available score divisions`, 'predictedPositive=TP+FP; actualPositive=TP+FN; accuracy=correct/n; brier=SSE/n; precision=TP/predictedPositive; recall=TP/actualPositive, only for positive denominators',
      'Omit each undefined division independently and save its specific reason. A defined zero is retained; no null, NaN, epsilon denominator or fake score fills an absent metric.',
      { n, correct, TP, FN, FP, TN, SSE }, { predictedPositive, actualPositive, ...metrics });
    const binTensors: TensorRecord[] = [];
    for (let bin = 0; bin < 2; bin++) {
      const binMembers = members.filter(row => row.bin === bin), binN = binMembers.length, binStem = `${stem}_bin${bin}`;
      let binCount = 0, sumP = 0, sumY = 0;
      texts[`${cohort}Bin${bin}MemberIds`] = binMembers.map(row => String(row.id));
      trace.add(`${binStem}_start`, `${title}: initialize probability bin ${bin}`, 'binCount=0; sumP=+0; sumY=+0',
        'Bins are fixed class1 probability intervals, independent of the decision cutoff. The exact half belongs to the upper bin; start fresh ordered sums even when the bin is empty.',
        { bin, lower: bin === 0 ? 0 : 0.5, upper: bin === 0 ? 0.5 : 1, upperInclusive: bin === 1 ? 1 : 0 }, { n: binCount, sumP, sumY });
      for (const row of binMembers) {
        const previousN = binCount, previousSumP = sumP, previousSumY = sumY;
        binCount += 1; sumP = finite(previousSumP + row.effectiveP, 'bin probability sum'); sumY = finite(previousSumY + row.labelOperand, 'bin label sum');
        trace.add(`${binStem}_fold_${row.id}`, `${title}: bin ${bin} retains item ${row.id}`, 'n=previousN+1; sumP=previousSumP+effectiveP; sumY=previousSumY+labelOperand',
          'Use the captured effective probability and floating label operand in ascending original ID order. These are two separate additions from their own fresh +0 folds.',
          { id: row.id, previousN, previousSumP, effectiveP: row.effectiveP, previousSumY, labelOperand: row.labelOperand }, { n: binCount, sumP, sumY });
      }
      binTensors.push(
        integers(`${binStem}_Count`, [1], ['Count'], [binN], 'Actual retained bin count, including a real empty-bin zero.'),
        tensor(`${binStem}_Sums`, [2], ['BinSumField'], [sumP, sumY], 'Fresh ascending-ID +0 sumP,sumY; empty-bin sums retain their actual +0 initializers.'),
      );
      if (binN > 0) {
        const meanP = finite(sumP / binN, 'bin mean probability'), observedFraction = finite(sumY / binN, 'bin observed fraction');
        const signedGap = finite(meanP - observedFraction, 'bin signed gap'), absoluteGap = finite(Math.abs(signedGap), 'bin absolute gap');
        const weight = finite(binN / n, 'bin weight'), contribution = finite(weight * absoluteGap, 'bin contribution');
        const contributionUnderflow = weight !== 0 && absoluteGap !== 0 && contribution === 0 ? 1 : 0;
        const previousAggregate = calibrationSum, previousMaxAbsoluteBinGap = maxAbsoluteBinGap, previousContributionUnderflowCount = contributionUnderflowCount;
        calibrationSum = finite(previousAggregate + contribution, 'calibration fold');
        if (absoluteGap > maxAbsoluteBinGap) maxAbsoluteBinGap = absoluteGap;
        contributionUnderflowCount += contributionUnderflow;
        trace.add(`${binStem}_finish`, `${title}: score occupied bin ${bin}`, 'meanP=sumP/binN; observedFraction=sumY/binN; signedGap=meanP-observedFraction; absoluteGap=abs(signedGap); weight=binN/cohortN; contribution=weight*absoluteGap; aggregate=previousAggregate+contribution',
          'Each division, subtraction, absolute value, multiplication and aggregate addition saves its actual operands/results in this order. Fold occupied bins low then high; retain gap maxima and rounded-contribution underflow evidence.',
          { binN, cohortN: n, sumP, sumY, previousAggregate, previousMaxAbsoluteBinGap, previousContributionUnderflowCount },
          { meanP, observedFraction, signedGap, absoluteGap, weight, contribution, contributionUnderflow, aggregate: calibrationSum, maxAbsoluteBinGap, contributionUnderflowCount });
        binTensors.push(
          integers(`${binStem}_MemberIds`, [binN], ['BinItem'], binMembers.map(row => row.id), 'Retained original IDs in this occupied bin, ascending.'),
          tensor(`${binStem}_Metrics`, [6], ['BinMetricField'], [meanP, observedFraction, signedGap, absoluteGap, weight, contribution], 'Actual meanP,observedFraction,signedGap,absoluteGap,weight,contribution words; no algebraic reassociation.'),
        );
        texts[`${cohort}Bin${bin}Availability`] = 'Defined: binN>0; both means, signed/absolute gap, weight and contribution exist.';
      } else {
        trace.add(`${binStem}_finish`, `${title}: empty bin ${bin}`, 'copy actual count and sum initializers; omit all bin means and contribution',
          'No bin members means no mean, observed fraction, gap, weight or contribution. No aggregate addition executes for this bin and no empty-shape member/metric tensor is created.',
          { binN, cohortN: n, sumP, sumY }, { n: binN, sumP, sumY });
        texts[`${cohort}Bin${bin}Availability`] = 'Unavailable: binN=0; member tensor, means, observed fraction, signed/absolute gap, weight and contribution are omitted; no aggregate term executed.';
      }
    }
    trace.add(`${stem}_calibration`, `${title}: saved calibration evidence`, 'copy final occupied-bin fold and maximum only when n>0',
      'A zero rounded aggregate is separate from maximum gap and underflow evidence. Empty cohorts have no calibration score, even though their initialized fold/counts remain saved.',
      { n, aggregate: calibrationSum, maxAbsoluteBinGap, contributionUnderflowCount },
      n > 0 ? { calibrationGap: calibrationSum, maxAbsoluteBinGap, contributionUnderflowCount } : { contributionUnderflowCount });
    texts[`${cohort}CalibrationAvailability`] = n > 0 ? 'Defined: separately rounded occupied-bin weight/product/fold.' : 'Unavailable: n=0; no calibration score or maximum-gap metric exists.';
    const looTensors: TensorRecord[] = [], looScores: number[] = [], looCounts: number[] = [], omissionIds: number[] = [];
    const endpoints: Record<string, number> = {}, endpointIds: Record<string, number> = {};
    if (n >= 2) {
      for (const omitted of members) {
        let retainedN = 0, retainedCorrect = 0, retainedSSE = 0;
        for (const row of members) if (row.id !== omitted.id) {
          const previousN = retainedN, previousCorrect = retainedCorrect, previousSSE = retainedSSE;
          retainedN += 1; retainedCorrect += row.correct; retainedSSE = finite(previousSSE + row.square, 'deletion SSE');
          trace.add(`${stem}_loo_${omitted.id}_fold_${row.id}`, `${title}: omit ${omitted.id}, retain ${row.id}`, 'n=previousN+1; correct=previousCorrect+rowCorrect; SSE=previousSSE+square',
            'A fresh +0 SSE and integer correctness fold visits all other retained IDs ascending. Reuse fixed captured squares/decisions; never subtract from a rounded total, refit or change the threshold.',
            { omittedId: omitted.id, id: row.id, previousN, previousCorrect, previousSSE, rowCorrect: row.correct, square: row.square }, { n: retainedN, correct: retainedCorrect, SSE: retainedSSE });
        }
        const accuracy = finite(retainedCorrect / retainedN, 'deletion accuracy'), brier = finite(retainedSSE / retainedN, 'deletion Brier');
        omissionIds.push(omitted.id); looScores.push(retainedSSE, accuracy, brier); looCounts.push(retainedN, retainedCorrect);
        trace.add(`${stem}_loo_${omitted.id}_metrics`, `${title}: scores omitting ${omitted.id}`, 'accuracy=correct/n; brier=SSE/n',
          'Divide the final fresh retained sums by their positive n-1 count. These words are the actual candidates for the descriptive endpoint comparisons.',
          { omittedId: omitted.id, n: retainedN, correct: retainedCorrect, SSE: retainedSSE }, { accuracy, brier });
        const previousEndpoints = { ...endpoints }, previousIds = { ...endpointIds };
        if (omissionIds.length === 1 || accuracy < endpoints.accuracyMin) { endpoints.accuracyMin = accuracy; endpointIds.accuracyMinId = omitted.id; }
        if (omissionIds.length === 1 || accuracy > endpoints.accuracyMax) { endpoints.accuracyMax = accuracy; endpointIds.accuracyMaxId = omitted.id; }
        if (omissionIds.length === 1 || brier < endpoints.brierMin) { endpoints.brierMin = brier; endpointIds.brierMinId = omitted.id; }
        if (omissionIds.length === 1 || brier > endpoints.brierMax) { endpoints.brierMax = brier; endpointIds.brierMaxId = omitted.id; }
        trace.add(`${stem}_loo_${omitted.id}_select`, `${title}: compare omission ${omitted.id} endpoints`, 'first candidate initializes all endpoints; later replace only on strict improvement',
          'Compare actual saved score words in increasing omission-ID order. Exact ties retain the first original omission ID; endpoint values copy saved candidates without a new division.',
          { omittedId: omitted.id, accuracy, brier, ...previousEndpoints, ...previousIds }, { ...endpoints, ...endpointIds });
      }
      looTensors.push(
        integers(`${stem}_OmissionIds`, [n], ['Omission'], omissionIds, 'All omitted original IDs in ascending order.'),
        tensor(`${stem}_LooScores`, [n, 3], ['Omission', 'LooScoreField'], looScores, 'Actual fresh retained SSE,accuracy,brier words for each omission, in omission-ID order.'),
        integers(`${stem}_LooCounts`, [n, 2], ['Omission', 'LooCountField'], looCounts, 'Actual retained n,correct integer folds for every omission.'),
        tensor(`${stem}_Endpoints`, [4], ['Endpoint'], Object.values(endpoints), 'Copied actual accuracyMin,accuracyMax,brierMin,brierMax words; descriptive deletion sensitivity only.'),
        integers(`${stem}_EndpointIds`, [4], ['Endpoint'], Object.values(endpointIds), 'First original omission ID attaining each accuracyMin,accuracyMax,brierMin,brierMax endpoint.'),
      );
      texts[`${cohort}LooAvailability`] = 'Defined: n>=2; fresh folds for every omission and strict first-ID endpoint selection.';
    } else {
      trace.add(`${stem}_looUnavailable`, `${title}: deletion distribution unavailable`, 'omissionCount=0; no deletion score or endpoint exists',
        'For zero or one retained item, removing an item cannot leave a nonempty scoring cohort. No deletion division, endpoint copy or empty-shape deletion tensor is created.',
        { n }, { omissionCount: 0 });
      texts[`${cohort}LooAvailability`] = n === 0 ? 'Unavailable: n=0; no items exist to omit.' : 'Unavailable: n=1; deletion leaves no scoring items.';
    }
    const cohortTensors: TensorRecord[] = [];
    if (n > 0) cohortTensors.push(integers(`${stem}_MemberIds`, [n], ['CohortItem'], members.map(row => row.id), 'Retained original IDs in ascending order; full0..5 or clean m..5.'));
    cohortTensors.push(
      integers(`${stem}_Counts`, [10], ['CountField'], [n, correct, TP, FN, FP, TN, predictedPositive, actualPositive, squareUnderflowCount, contributionUnderflowCount], 'Actual n,correct,TP,FN,FP,TN,predictedPositive,actualPositive,squareUnderflowCount,contributionUnderflowCount VALUE fields.'),
      tensor(`${stem}_Statistics`, [2], ['StatisticField'], [SSE, maxAbsoluteResidual], 'Actual ordered SSE and maxAbsoluteResidual accumulator words; empty-cohort values are literal +0 initializers, not means.'),
    );
    for (const [key, word] of Object.entries(metrics)) cohortTensors.push(tensor(`${stem}_${key}`, [1], ['Metric'], [word], `Actual saved ${key} division word; this tensor exists only with a positive denominator.`));
    tensors.push(...cohortTensors, ...binTensors);
    if (n > 0) tensors.push(tensor(`${stem}_Calibration`, [2], ['CalibrationField'], [calibrationSum, maxAbsoluteBinGap], 'Actual final occupied-bin contribution fold and maximum absolute gap words; no empty-cohort placeholder.'));
    tensors.push(...looTensors);
    const titleKey = (key: string) => `${cohort}${key[0].toUpperCase()}${key.slice(1)}`;
    summary[`${cohort}Count`] = n; summary[`${cohort}Correct`] = correct;
    summary[`${cohort}TP`] = TP; summary[`${cohort}FN`] = FN; summary[`${cohort}FP`] = FP; summary[`${cohort}TN`] = TN;
    summary[`${cohort}PredictedPositive`] = predictedPositive; summary[`${cohort}ActualPositive`] = actualPositive;
    summary[`${cohort}SSE`] = SSE; summary[`${cohort}MaxAbsoluteResidual`] = maxAbsoluteResidual;
    summary[`${cohort}SquareUnderflowCount`] = squareUnderflowCount; summary[`${cohort}ContributionUnderflowCount`] = contributionUnderflowCount;
    for (const [key, word] of Object.entries(metrics)) summary[titleKey(key)] = word;
    if (n > 0) { summary[`${cohort}CalibrationGap`] = calibrationSum; summary[`${cohort}MaxAbsoluteBinGap`] = maxAbsoluteBinGap; }
    for (const [key, word] of Object.entries(endpoints)) summary[titleKey(key)] = word;
    for (const [key, id] of Object.entries(endpointIds)) summary[titleKey(key)] = id;
  }
  return snapshot({ state, summary, tensors, texts });
}
