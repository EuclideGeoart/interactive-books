import { bounded, finite, NumericalFault, stableSoftmax, tensor, unavailable, type NumericalResult, type TensorRecord } from '../../../platform/numerics';
import { traceFrom } from '../../../platform/trace';
import { componentTrace, type ComponentTrace } from '../../p07/model/components';
export { componentTrace as languageTrace } from '../../p07/model/components';

export const CLASS_IDS = Object.freeze([97, 98, 512]);
export const CONTENT_IDS = Object.freeze([97, 98]);
export const PAD = 768;
export const PARAMETER_DEFAULTS = Object.freeze({
  e00: 1, e01: 0, e10: 0, e11: 1,
  u00: 1, u01: 0, u02: 0, u10: 0, u11: 1, u12: 0,
  b0: 0, b1: 0, b2: 0,
});
export type DefinedLanguageResult = Extract<NumericalResult, { status: 'defined' }>;

export function classRow(id: number): number {
  const row = CLASS_IDS.indexOf(id);
  if (row < 0) throw new NumericalFault('INVALID_INPUT', 'A prediction target must be a=97, b=98 or EOS=512; PAD is not a class.');
  return row;
}
export function contentRow(id: number): number {
  const row = CONTENT_IDS.indexOf(id);
  if (row < 0) throw new NumericalFault('INVALID_INPUT', 'A computed input must be a=97 or b=98; E has only two content rows.');
  return row;
}

export function languageState(state: Record<string, number>, defaults: Readonly<Record<string, number>>, stage: 40 | 41 | 42): Record<string, number> {
  if (stage !== 40 && stage !== 41 && stage !== 42) throw new NumericalFault('INVALID_INPUT', 'Use language stage 40, 41 or 42.');
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the named scalar data fields.');
  const names = Object.keys(defaults), keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every own field and no extra or symbol fields, including inactive slots.');
  // Inspect every descriptor before reading a value, so even a late accessor is never invoked.
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field, not an accessor.`);
  }
  const s: Record<string, number> = {};
  for (const key of names) {
    const value = Object.getOwnPropertyDescriptor(state, key)!.value;
    finite(value, key);
    if (key === 'T') {
      s[key] = bounded(value, 1, 3, key);
      if (!Number.isInteger(value)) throw new NumericalFault('INVALID_INPUT', 'T must be an integer from 1 to 3.');
    } else if (/^[xsy]\d$/.test(key)) {
      const choices = key[0] === 'x' ? CONTENT_IDS : key[0] === 's' ? [...CLASS_IDS, PAD] : CLASS_IDS;
      if (!choices.includes(value)) throw new NumericalFault('INVALID_INPUT', `${key} must be one of ${choices.join(', ')}.`);
      s[key] = value;
    } else if (/^m\d$/.test(key)) {
      if (value !== 0 && value !== 1) throw new NumericalFault('INVALID_INPUT', `${key} must be numeric 0 or 1.`);
      s[key] = value;
    } else s[key] = bounded(value, key[0] === 'z' ? -40 : key[0] === 'b' ? -4 : -2, key[0] === 'z' ? 40 : key[0] === 'b' ? 4 : 2, key);
  }
  if (stage === 41) {
    contentRow(s.s0);
    let padding = false, ended = false;
    for (let t = 0; t < 4; t++) {
      const id = s[`s${t}`];
      if (id === PAD) { padding = true; continue; }
      if (padding) throw new NumericalFault('INVALID_INPUT', 'PAD must form a contiguous tail; no content may follow PAD.');
      if (ended) throw new NumericalFault('INVALID_INPUT', 'EOS may appear once, only as the last non-PAD token.');
      ended = id === 512;
    }
  }
  return s;
}

export function intTensor(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  if (values.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647))
    throw new NumericalFault('INVALID_INPUT', `${id} requires exact int32 values.`);
  const record = tensor(id, shape, axes, values, provenance);
  record.dtype = 'int32'; record.precision = 0;
  return record;
}
export function classTensors(): TensorRecord[] {
  return [intTensor('ClassIDs', [3], ['Class'], [...CLASS_IDS], 'Compact prediction class c=0,1,2 maps to public ID a=97,b=98,EOS=512; PAD is excluded.')];
}
export function parameterTensors(s: Record<string, number>): TensorRecord[] {
  return [
    intTensor('EmbeddingIDs', [2], ['Content'], [...CONTENT_IDS], 'Embedding row r=0,1 maps only to a=97,b=98; EOS is never an active input.'),
    tensor('E', [2, 2], ['Content', 'Feature'], [s.e00, s.e01, s.e10, s.e11], 'All four editable content embedding entries; no EOS or PAD row.'),
    tensor('U', [2, 3], ['Feature', 'Class'], [s.u00, s.u01, s.u02, s.u10, s.u11, s.u12], 'All six editable output weights; feature-last h[2] times U[2,3].'),
    tensor('Bias', [3], ['Class'], [s.b0, s.b1, s.b2], 'All three editable output biases, added after the two-product sum.'),
  ];
}
export interface Distribution {
  logits: number[]; max: number; shifted: number[]; terms: number[]; denominator: number; logS: number; lse: number;
  probabilities: number[]; nextRow: number; nextID: number; nextProbability: number;
}
export interface AffineDistribution extends Distribution { inputRow: number; h: number[] }
export interface TargetLoss {
  targetID: number; targetRow: number; targetLogit: number; probability: number; gap: number; nll: number; weight: number; contribution: number;
}

export function distribution(logits: number[], prefix: string, trace: ComponentTrace): Distribution {
  if (!Array.isArray(logits) || logits.length !== 3) throw new NumericalFault('SHAPE_MISMATCH', 'Exactly three prediction logits are required.');
  const softmax = stableSoftmax(logits), { max, terms, denominator, probabilities } = softmax;
  const shifted = logits.map(logit => finite(logit - max, 'shifted logit'));
  trace.add(`${prefix}_max`, 'Find the row maximum', 'm=max(z0,z1,z2)', 'Every class is allowed. This maximum is a numerical stabilizer, not a target lookup.',
    { z0: logits[0], z1: logits[1], z2: logits[2] }, { max });
  for (let c = 0; c < 3; c++) trace.add(`${prefix}_exp_${c}`, `Shift and exponentiate class ${c}`, 'shifted=z_c-m; term=exp(shifted)',
    'Subtract the same maximum from all classes. At least one term is exactly exp(0)=1; no clipping or epsilon is used.',
    { c, logit: logits[c], max }, { shifted: shifted[c], term: terms[c] });
  const logS = finite(Math.log(denominator), 'log shifted denominator'), lse = finite(max + logS, 'logsumexp');
  trace.add(`${prefix}_normalize`, 'Sum shifted terms and save logsumexp', 'S=(term0+term1)+term2; logS=ln(S); LSE=m+logS',
    'The shared stableSoftmax adds the three terms left to right from zero. LSE is saved, while NLL will use the factored max-minus-target form.',
    { term0: terms[0], term1: terms[1], term2: terms[2], max }, { denominator, logS, lse });
  for (let c = 0; c < 3; c++) trace.add(`${prefix}_probability_${c}`, `Normalize class ${c}`, 'P_c=term_c/S',
    'This is the stored binary64 probability, before any display formatting; class rows are compact indices, not public IDs.',
    { c, term: terms[c], denominator }, { probability: probabilities[c] });
  let nextRow = 0;
  for (let c = 1; c < 3; c++) if (logits[c] > logits[nextRow]) nextRow = c;
  const nextID = CLASS_IDS[nextRow], nextProbability = probabilities[nextRow];
  trace.add(`${prefix}_argmax`, 'Select the most probable next class', 'argmax computed logits; on an exact logit tie keep the smallest compact class',
    'Order is a,b,EOS. Stored probabilities may round to an apparent tie even for unequal logits. Keep the selected class probability; never feed the prediction back as a teacher-forced input.',
    { z0: logits[0], z1: logits[1], z2: logits[2] }, { nextRow, nextID, nextProbability });
  return { logits: [...logits], max, shifted, terms: [...terms], denominator, logS, lse, probabilities: [...probabilities], nextRow, nextID, nextProbability };
}
export function affineDistribution(s: Record<string, number>, t: number, publicID: number, prefix: string, trace: ComponentTrace): AffineDistribution {
  const inputRow = contentRow(publicID), h = [s[`e${inputRow}0`], s[`e${inputRow}1`]];
  trace.add(`${prefix}_input`, `Read observed current token at position ${t}`, 'r=contentRow(currentID); h=E[r,:]; receptiveStart=receptiveEnd=t',
    'Only the observed current token enters this one-token affine conditional. A later target is not an operand; older prefix tokens are outside this declared field.',
    { t, publicID }, { inputRow, receptiveStart: t, receptiveEnd: t, h0: h[0], h1: h[1] });
  const logits: number[] = [];
  for (let c = 0; c < 3; c++) {
    const u0 = s[`u0${c}`], u1 = s[`u1${c}`], bias = s[`b${c}`];
    const product0 = finite(h[0] * u0, 'first affine product'), product1 = finite(h[1] * u1, 'second affine product');
    const sum = finite(product0 + product1, 'affine sum'), logit = finite(sum + bias, 'affine logit');
    logits.push(logit);
    trace.add(`${prefix}_affine_${c}`, `Output affine for compact class ${c}`, 'product0=h0*u0; product1=h1*u1; sum=product0+product1; logit=sum+bias',
      'Both products, their sum and the bias addition are actual operands and results. No target or predicted previous token enters this affine.',
      { c, h0: h[0], h1: h[1], u0, u1, bias }, { product0, product1, sum, logit });
  }
  return { ...distribution(logits, prefix, trace), inputRow, h };
}
export function targetLoss(row: Distribution, targetID: number, weight: number, prefix: string, trace: ComponentTrace): TargetLoss {
  if (weight !== 0 && weight !== 1) throw new NumericalFault('INVALID_INPUT', 'Target loss weight must be numeric 0 or 1.');
  const targetRow = classRow(targetID), targetLogit = row.logits[targetRow], probability = row.probabilities[targetRow];
  const gap = finite(row.max - targetLogit, 'max minus target logit'), nll = finite(gap + row.logS, 'factored NLL');
  const contribution = finite(weight * nll, 'weighted NLL');
  trace.add(`${prefix}_target`, 'Score the observed next target after prediction', 'gap=m-z_y; nll=gap+logS; contribution=weight*nll',
    'NLL is negative log likelihood in nats (natural-log units). It is computed from logits, not -log of a rounded probability or a rounded LSE subtraction. A manual zero weight leaves the actual NLL visible.',
    { targetID, targetRow, targetLogit, max: row.max, logS: row.logS, probability, weight }, { gap, nll, contribution });
  return { targetID, targetRow, targetLogit, probability, gap, nll, weight, contribution };
}
export function reduceLoss(losses: TargetLoss[], trace: ComponentTrace) {
  let validCount = 0, lossSum = 0;
  for (let k = 0; k < losses.length; k++) {
    const { weight, nll, contribution } = losses[k], previousCount = validCount, previousLossSum = lossSum;
    validCount += weight; lossSum = finite(lossSum + contribution, 'weighted loss sum');
    trace.add(`reduce_${k}`, `Accumulate computed loss row ${k}`, 'count=previousCount+weight; contribution=weight*nll; lossSum=previousLossSum+contribution',
      'The effective numeric mask controls both numerator and denominator. Uncomputed PAD rows never enter this list.',
      { k, weight, nll, previousCount, previousLossSum }, { validCount, contribution, lossSum });
  }
  if (validCount === 0) throw new NumericalFault('UNAVAILABLE', 'No valid target remains: every target is PAD or has effective mask 0. Mean NLL and perplexity are undefined.');
  const meanNLL = finite(lossSum / validCount, 'mean NLL'), perplexity = finite(Math.exp(meanNLL), 'perplexity');
  trace.add('reduction', 'Average over valid targets and exponentiate', 'meanNLL=lossSum/validCount; perplexity=exp(meanNLL)',
    'The denominator counts effective targets, not storage slots or all computed rows. Perplexity is an exponential of mean NLL, not an arithmetic mean of inverse probabilities.',
    { validCount, lossSum }, { meanNLL, perplexity });
  return { validCount, lossSum, meanNLL, perplexity };
}

export function distributionTensors(rows: Distribution[], axis: string): TensorRecord[] {
  if (!rows.length) return [];
  const n = rows.length;
  return [
    tensor('Logits', [n, 3], [axis, 'Class'], rows.flatMap(row => row.logits), 'Actual pre-softmax logits in compact a,b,EOS class order.'),
    tensor('Shifted', [n, 3], [axis, 'Class'], rows.flatMap(row => row.shifted), 'Each saved logit minus that row\'s maximum.'),
    tensor('Terms', [n, 3], [axis, 'Class'], rows.flatMap(row => row.terms), 'exp(Shifted), from the shared stableSoftmax; no masked classes.'),
    tensor('Max', [n], [axis], rows.map(row => row.max), 'Maximum of the three logits for each computed row.'),
    tensor('Denominator', [n], [axis], rows.map(row => row.denominator), 'Left-to-right sum from zero of the three shifted exponential terms.'),
    tensor('LogS', [n], [axis], rows.map(row => row.logS), 'Natural log of the shifted exponential denominator.'),
    tensor('LSE', [n], [axis], rows.map(row => row.lse), 'Saved max+LogS; not subtracted from a target logit to compute NLL.'),
    tensor('P', [n, 3], [axis, 'Class'], rows.flatMap(row => row.probabilities), 'Terms/Denominator, actual binary64 probabilities before display rounding.'),
    intTensor('NextRows', [n], [axis], rows.map(row => row.nextRow), 'Argmax computed logit; exact logit ties choose the lowest row a,b,EOS.'),
    intTensor('NextIDs', [n], [axis], rows.map(row => row.nextID), 'Public prediction IDs mapped from NextRows; these are not teacher-forced inputs.'),
  ];
}
export function targetTensors(losses: TargetLoss[], axis: string): TensorRecord[] {
  if (!losses.length) return [];
  const n = losses.length;
  return [
    tensor('TargetLogits', [n], [axis], losses.map(row => row.targetLogit), 'Actual logit gathered at the compact target class, after the causal prediction.'),
    tensor('TargetProbability', [n], [axis], losses.map(row => row.probability), 'Actual saved probability gathered for a non-PAD target; never used as a rounded NLL input.'),
    tensor('NLL', [n], [axis], losses.map(row => row.nll), 'Factored (max-targetLogit)+LogS in natural-log units, including manually masked computed rows.'),
    intTensor('Weights', [n], [axis], losses.map(row => row.weight), 'Effective numeric 0/1 weights of computed target rows only.'),
    tensor('Contributions', [n], [axis], losses.map(row => row.contribution), 'Weight*NLL; manual mask zero is a real weighted zero, not an uncomputed PAD loss.'),
  ];
}
export function languageResult(summary: Record<string, number>, trace: ReturnType<typeof componentTrace>, tensors: TensorRecord[]): NumericalResult {
  return traceFrom({ status: 'defined', outputs: { ...summary, ...trace.outputs }, steps: trace.steps, tensors });
}
export function languageUnavailable(error: unknown): NumericalResult { return traceFrom(unavailable(error)); }
