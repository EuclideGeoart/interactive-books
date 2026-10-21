import { bounded, finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { ComponentTrace } from '../../p07/model/components';
import { integerTensor } from '../../p09/model/text';
import { CHOICE_DEFAULTS, CHOICE_IDS, directDistribution, type DirectDistribution } from './choice';

export const SAMPLING_DEFAULTS = Object.freeze({ ...CHOICE_DEFAULTS, temperature: 1, topK: 3, topP: 1, seed: 0 });
export interface SamplingOptions { temperature: number; topK: number; topP: number; seed: number }
export function ownDataFields(state: unknown, names: string[]): Record<string, unknown> {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the named own data fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every named field, including inactive values, and no extra or symbol fields.');
  const raw: Record<string, unknown> = {};
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field, not an accessor.`);
    raw[key] = descriptor.value;
  }
  return raw;
}
export function samplingOptions(options: unknown, V: number): SamplingOptions {
  bounded(V, 3, 5, 'V');
  if (!Number.isInteger(V)) throw new NumericalFault('INVALID_INPUT', 'V must be an integer from 3 to 5.');
  const raw = ownDataFields(options, ['temperature', 'topK', 'topP', 'seed']);
  const temperature = bounded(raw.temperature as number, .25, 4, 'temperature');
  const topK = bounded(raw.topK as number, 1, V, 'topK');
  if (!Number.isInteger(topK)) throw new NumericalFault('INVALID_INPUT', 'topK must be an integer from 1 to the active class count.');
  const topP = finite(raw.topP as number, 'topP');
  if (!(topP > 0 && topP <= 1)) throw new NumericalFault('INVALID_INPUT', 'topP must be strictly positive and at most 1.');
  const seed = bounded(raw.seed as number, 0, 4294967295, 'seed');
  if (!Number.isInteger(seed)) throw new NumericalFault('INVALID_INPUT', 'seed must be an unsigned 32-bit integer.');
  return { temperature, topK, topP, seed };
}
export function samplingState(state: unknown): Record<string, number> {
  const raw = ownDataFields(state, Object.keys(SAMPLING_DEFAULTS)), V = bounded(raw.V as number, 3, 5, 'V');
  if (!Number.isInteger(V)) throw new NumericalFault('INVALID_INPUT', 'V must be an integer from 3 to 5.');
  const logits: Record<string, number> = {};
  for (let c = 0; c < 5; c++) logits[`z${c}`] = bounded(raw[`z${c}`] as number, -40, 40, `z${c}`);
  return { V, ...logits, ...samplingOptions({ temperature: raw.temperature, topK: raw.topK, topP: raw.topP, seed: raw.seed }, V) };
}
export interface RNGStep { seed: number; signedProduct: number; increment: number; sum: number; nextSeed: number; uniform: number; drawCount: number }
export function rngStep(seed: number): RNGStep {
  bounded(seed, 0, 4294967295, 'seed');
  if (!Number.isInteger(seed)) throw new NumericalFault('INVALID_INPUT', 'seed must be an unsigned 32-bit integer.');
  const signedProduct = Math.imul(1664525, seed), increment = 1013904223, sum = signedProduct + increment;
  const nextSeed = sum >>> 0, uniform = nextSeed / 4294967296;
  return snapshot({ seed, signedProduct, increment, sum, nextSeed, uniform, drawCount: 1 });
}
export interface SampleDecision {
  classIDs: number[]; logits: number[]; scaled: number[]; base: DirectDistribution;
  rankCompact: number[]; rankIDs: number[]; topKMask: number[]; topKRunning: number[]; topKMass: number; topKP: number[];
  nucleusCompact: number[]; nucleusIDs: number[]; nucleusBefore: number[]; nucleusRunning: number[]; nucleusCrossed: number[]; nucleusContinue: number[];
  finalMask: number[]; finalRunning: number[]; finalMass: number; finalP: number[];
  cdfCompact: number[]; cdfIDs: number[]; cdfBefore: number[]; cdfRunning: number[]; rng: RNGStep;
  selectedCDFIndex: number; sampledRow: number; sampledID: number; sampledProbability: number; candidateCount: number; positiveCount: number; fallback: number; tensors: TensorRecord[];
}
// Derived inputs are finite logits, without the editable raw-state [-40,40] clipping bound.
export function sampleNext(logits: number[], options: SamplingOptions, trace: ComponentTrace, prefix = 'sample'): SampleDecision {
  if (typeof prefix !== 'string' || !prefix.length) throw new NumericalFault('INVALID_INPUT', 'prefix must be an actual nonempty string.');
  if (!Array.isArray(logits) || Object.getPrototypeOf(logits) !== Array.prototype)
    throw new NumericalFault('INVALID_INPUT', 'logits must be an ordinary dense Array without a custom prototype.');
  const lengthDescriptor = Object.getOwnPropertyDescriptor(logits, 'length');
  if (!lengthDescriptor || !Object.hasOwn(lengthDescriptor, 'value')) throw new NumericalFault('INVALID_INPUT', 'logits length must be an own data descriptor.');
  const V = lengthDescriptor.value as number;
  if (V < 3 || V > 5) throw new NumericalFault('UNSUPPORTED_SIZE', 'logits requires 3 to 5 active entries.');
  const names = Array.from({ length: V }, (_, c) => String(c));
  if (Reflect.ownKeys(logits).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key))))
    throw new NumericalFault('INVALID_INPUT', 'logits allows only indexed own data and length, without extra or symbol fields.');
  for (let c = 0; c < V; c++) {
    const descriptor = Object.getOwnPropertyDescriptor(logits, String(c));
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `logits[${c}] must be an own data entry, not a hole or accessor.`);
  }
  const s = samplingOptions(options, V), z = logits.map((value, c) => finite(value, `logit ${c}`));
  const classIDs = CHOICE_IDS.slice(0, V), scaled = z.map(value => finite(value / s.temperature, 'temperature-scaled logit'));
  trace.add(`${prefix}_scale`, 'Divide every active computed logit by temperature', 'scaled_c=logit_c/temperature',
    'All active operands and computed divisions are saved. Positive temperature is validated before arithmetic; no derived-logit clipping occurs.',
    { temperature: s.temperature, ...Object.fromEntries(z.map((value, c) => [`logit${c}`, value])) }, Object.fromEntries(scaled.map((value, c) => [`scaled${c}`, value])));
  const base = directDistribution(scaled, classIDs, trace, `${prefix}_base`);
  const rankCompact = Array.from({ length: V }, (_, c) => c).sort((a, b) => scaled[a] > scaled[b] ? -1 : scaled[a] < scaled[b] ? 1 : classIDs[a] - classIDs[b]);
  const rankIDs = rankCompact.map(c => classIDs[c]), rankInputs: Record<string, number> = {}, rankOutputs: Record<string, number> = {};
  for (let c = 0; c < V; c++) { rankInputs[`scaled${c}`] = scaled[c]; rankInputs[`publicID${c}`] = classIDs[c]; }
  rankCompact.forEach((c, r) => { rankOutputs[`compact${r}`] = c; rankOutputs[`publicID${r}`] = classIDs[c]; rankOutputs[`score${r}`] = scaled[c]; });
  trace.add(`${prefix}_rank`, 'Rank computed scaled scores, breaking ties by public ID', 'descending computed scaled logit; exact score tie => ascending public token ID',
    'This order intentionally differs from the base helper greedy metadata, whose ties retain the lowest compact index. No stored or formatted probability is sorted.', rankInputs, rankOutputs);
  const topKMask = Array<number>(V).fill(0), topKRunning: number[] = [], topKInputs: Record<string, number> = { topK: s.topK }, topKOutputs: Record<string, number> = {};
  let topKMass = 0;
  rankCompact.forEach((c, r) => {
    const keep = r < s.topK ? 1 : 0; topKMask[c] = keep;
    topKInputs[`compact${r}`] = c; topKInputs[`publicID${r}`] = classIDs[c]; topKInputs[`baseP${r}`] = base.probabilities[c]; topKOutputs[`keep${r}`] = keep;
    if (keep) { topKInputs[`before${r}`] = topKMass; topKMass = finite(topKMass + base.probabilities[c], 'top-k mass'); topKRunning.push(topKMass); topKOutputs[`running${r}`] = topKMass; }
  });
  if (!(topKMass > 0)) throw new NumericalFault('UNAVAILABLE', 'The top-k retained base probability mass must be positive.');
  topKOutputs.mass = topKMass;
  trace.add(`${prefix}_topk_mass`, 'Keep top-k ranks and add their stored base probabilities', 'mass starts at 0; in rank order mass=previous+baseP for each kept rank',
    'The complete rank keep decisions are saved. Only retained terms enter the left-to-right sum; no epsilon or replacement class is added.', topKInputs, topKOutputs);
  const topKP = base.probabilities.map((value, c) => topKMask[c] ? finite(value / topKMass, 'top-k probability') : 0);
  trace.add(`${prefix}_topk_normalize`, 'Renormalize top-k and retain exact removed zeros', 'topKP_c=topKMask_c?baseP_c/topKMass:0',
    'Arrays retain every active compact class, including exact algorithmic zero for removed classes.',
    { mass: topKMass, ...Object.fromEntries(base.probabilities.flatMap((value, c) => [[`baseP${c}`, value], [`keep${c}`, topKMask[c]]])) }, Object.fromEntries(topKP.map((value, c) => [`topKP${c}`, value])));
  const nucleusCompact: number[] = [], nucleusBefore: number[] = [], nucleusRunning: number[] = [], nucleusCrossed: number[] = [], nucleusContinue: number[] = [];
  const finalMask = Array<number>(V).fill(0), nucleusInputs: Record<string, number> = { topP: s.topP, topK: s.topK }, nucleusOutputs: Record<string, number> = {};
  let cumulative = 0;
  for (let r = 0; r < s.topK; r++) {
    const c = rankCompact[r], before = cumulative; cumulative = finite(before + topKP[c], 'nucleus cumulative');
    const crossed = cumulative >= s.topP ? 1 : 0, again = r + 1 < s.topK && (s.topP === 1 || !crossed) ? 1 : 0;
    nucleusCompact.push(c); nucleusBefore.push(before); nucleusRunning.push(cumulative); nucleusCrossed.push(crossed); nucleusContinue.push(again); finalMask[c] = 1;
    nucleusInputs[`compact${r}`] = c; nucleusInputs[`publicID${r}`] = classIDs[c]; nucleusInputs[`topKP${r}`] = topKP[c]; nucleusInputs[`before${r}`] = before;
    nucleusOutputs[`running${r}`] = cumulative; nucleusOutputs[`keep${r}`] = 1; nucleusOutputs[`crossed${r}`] = crossed; nucleusOutputs[`continue${r}`] = again;
    if (!again) break;
  }
  const nucleusIDs = nucleusCompact.map(c => classIDs[c]), candidateCount = nucleusCompact.length;
  nucleusOutputs.candidateCount = candidateCount;
  trace.add(`${prefix}_nucleus`, 'Visit ranked top-k entries through the first top-p crossing', 'include each visited token; continue while cumulative<topP; topP===1 retains all topK',
    'Every visited operand, running sum and keep/continue decision is real. At topP1 even a rounded prefix cumulative of1 cannot discard the remaining top-k tail.', nucleusInputs, nucleusOutputs);
  let finalMass = 0;
  const finalRunning: number[] = [], massInputs: Record<string, number> = {}, massOutputs: Record<string, number> = {};
  nucleusCompact.forEach((c, r) => { massInputs[`compact${r}`] = c; massInputs[`topKP${r}`] = topKP[c]; massInputs[`before${r}`] = finalMass; finalMass = finite(finalMass + topKP[c], 'nucleus mass'); finalRunning.push(finalMass); massOutputs[`running${r}`] = finalMass; });
  if (!(finalMass > 0)) throw new NumericalFault('UNAVAILABLE', 'The nucleus retained top-k probability mass must be positive.');
  massOutputs.mass = finalMass;
  trace.add(`${prefix}_final_mass`, 'Sum the actual kept top-k probabilities again in rank order', 'mass starts at 0; mass=previous+topKP for each nucleus entry',
    'This second mass uses the saved top-k probabilities, not the original base probabilities or an ideal-real formula.', massInputs, massOutputs);
  const finalP = topKP.map((value, c) => finalMask[c] ? finite(value / finalMass, 'final sampling probability') : 0);
  trace.add(`${prefix}_final_normalize`, 'Normalize the nucleus into the final sampling distribution', 'finalP_c=finalMask_c?topKP_c/finalMass:0',
    'Kept entries may have actual zero probability after helper underflow. Removed entries are exact zero; positive support is checked before selection.',
    { mass: finalMass, ...Object.fromEntries(topKP.flatMap((value, c) => [[`topKP${c}`, value], [`keep${c}`, finalMask[c]]])) }, Object.fromEntries(finalP.map((value, c) => [`finalP${c}`, value])));
  const cdfCompact = [...nucleusCompact].sort((a, b) => classIDs[a] - classIDs[b]), cdfIDs = cdfCompact.map(c => classIDs[c]);
  const cdfBefore: number[] = [], cdfRunning: number[] = [], cdfInputs: Record<string, number> = {}, cdfOutputs: Record<string, number> = {};
  let total = 0, positiveCount = 0, lastPositive = -1;
  cdfCompact.forEach((c, i) => { cdfBefore.push(total); cdfInputs[`compact${i}`] = c; cdfInputs[`publicID${i}`] = classIDs[c]; cdfInputs[`probability${i}`] = finalP[c]; cdfInputs[`before${i}`] = total; total = finite(total + finalP[c], 'CDF cumulative'); cdfRunning.push(total); cdfOutputs[`running${i}`] = total; if (finalP[c] > 0) { positiveCount++; lastPositive = i; } cdfOutputs[`positive${i}`] = finalP[c] > 0 ? 1 : 0; });
  if (lastPositive < 0) throw new NumericalFault('UNAVAILABLE', 'Sampling requires positive support.');
  cdfOutputs.positiveCount = positiveCount; cdfOutputs.lastPositive = lastPositive;
  trace.add(`${prefix}_cdf`, 'Build a separately ordered CDF by ascending public ID', 'CDF starts at 0; cumulative_i=previous+finalP[public-order compact_i]',
    'Every retained entry is present, including kept zero probabilities. The final cumulative is saved as computed, never forced to1.', cdfInputs, cdfOutputs);
  const rng = rngStep(s.seed);
  trace.add(`${prefix}_rng`, 'Advance the Book III unsigned 32-bit LCG exactly once', 'signedProduct=imul(1664525,seed); sum=signedProduct+1013904223; nextSeed=sum>>>0; u=nextSeed/4294967296',
    'One draw is consumed even for a single candidate. Unsigned states and the integer sum use exact integer-valued binary64 evidence, never signed-int32 wrapping storage.',
    { seed: rng.seed, multiplier: 1664525, increment: rng.increment, modulus: 4294967296 }, { signedProduct: rng.signedProduct, sum: rng.sum, nextSeed: rng.nextSeed, uniform: rng.uniform, drawCount: rng.drawCount });
  let selectedCDFIndex = -1;
  const selectInputs: Record<string, number> = { uniform: rng.uniform }, selectOutputs: Record<string, number> = {};
  cdfCompact.forEach((c, i) => {
    const positive = finalP[c] > 0 ? 1 : 0, below = rng.uniform < cdfRunning[i] ? 1 : 0, take = selectedCDFIndex < 0 && positive && below ? 1 : 0;
    selectInputs[`compact${i}`] = c; selectInputs[`probability${i}`] = finalP[c]; selectInputs[`cumulative${i}`] = cdfRunning[i];
    selectOutputs[`positive${i}`] = positive; selectOutputs[`below${i}`] = below; selectOutputs[`take${i}`] = take;
    if (take) selectedCDFIndex = i;
  });
  const fallback = selectedCDFIndex < 0 ? 1 : 0;
  if (fallback) selectedCDFIndex = lastPositive;
  const sampledRow = cdfCompact[selectedCDFIndex], sampledID = classIDs[sampledRow], sampledProbability = finalP[sampledRow];
  Object.assign(selectOutputs, { fallback, selectedCDFIndex, sampledRow, sampledID, sampledProbability, candidateCount });
  trace.add(`${prefix}_select`, 'Select the first positive half-open CDF interval', 'first positive entry with u<cumulative; if none, use last positive entry and record fallback1',
    'Equality belongs to the following interval. Every exact predicate is saved. The fallback covers a finite summation gap; it does not alter any saved probability or CDF.', selectInputs, selectOutputs);
  const f = (id: string, axis: string, values: number[], provenance: string) => tensor(id, [values.length], [axis], values, provenance);
  const tensors: TensorRecord[] = [
    f('InputLogits', 'Class', z, 'Validated actual sampler logits; derived logits are not clipped.'),
    f('ScaledLogits', 'Class', scaled, 'Actual InputLogits/temperature in compact order.'),
    ...base.tensors.map(record => ({ ...record, id: `Base${record.id}`, provenance: `Full scaled-logit base distribution; its Next metadata is greedy, not sampled. ${record.provenance}` })),
    ...integerTensor('RankCompact', 'Rank', rankCompact, 'Descending computed ScaledLogits; exact ties ascend public ID.'),
    ...integerTensor('RankIDs', 'Rank', rankIDs, 'Public IDs gathered at RankCompact.'),
    ...integerTensor('TopKMask', 'Class', topKMask, 'Complete active compact mask; first topK ranks are1.'),
    f('TopKRunning', 'TopKRank', topKRunning, 'Actual baseP rank-order running sums from zero.'),
    f('TopKMass', 'Scalar', [topKMass], 'Last actual TopKRunning value, required positive.'),
    f('TopKP', 'Class', topKP, 'Kept BaseP/TopKMass; removed compact classes exact0.'),
    ...integerTensor('NucleusCompact', 'NucleusRank', nucleusCompact, 'Actual visited top-k rank prefix, including first crossing; topP1 visits all.'),
    ...integerTensor('NucleusIDs', 'NucleusRank', nucleusIDs, 'Public IDs at actual visited nucleus ranks.'),
    f('NucleusBefore', 'NucleusRank', nucleusBefore, 'Actual cumulative operand before each visited TopKP addition.'),
    f('NucleusRunning', 'NucleusRank', nucleusRunning, 'Actual cumulative TopKP in visited rank order.'),
    ...integerTensor('NucleusCrossed', 'NucleusRank', nucleusCrossed, 'Exact saved cumulative>=topP predicate for each visit.'),
    ...integerTensor('NucleusContinue', 'NucleusRank', nucleusContinue, 'Actual next-visit decision, including topP===1 special policy.'),
    ...integerTensor('FinalMask', 'Class', finalMask, 'Complete active compact mask of actually visited nucleus entries.'),
    f('FinalRunning', 'NucleusRank', finalRunning, 'Second actual kept TopKP mass accumulation in rank order, from zero.'),
    f('FinalMass', 'Scalar', [finalMass], 'Last actual FinalRunning value, required positive.'),
    f('FinalP', 'Class', finalP, 'Actual kept TopKP/FinalMass; all removed entries exact0.'),
    ...integerTensor('CDFCompact', 'CDFEntry', cdfCompact, 'Retained compact indices sorted separately by ascending public ID.'),
    ...integerTensor('CDFIDs', 'CDFEntry', cdfIDs, 'Ascending public IDs, including retained zero-probability entries.'),
    f('CDFBefore', 'CDFEntry', cdfBefore, 'Actual final-P cumulative operand before each public-order addition.'),
    f('CDFRunning', 'CDFEntry', cdfRunning, 'Actual public-order cumulative sum; last entry is not forced to1.'),
    { ...f('RNGState', 'StateEndpoint', [rng.seed, rng.nextSeed], 'Initial and next unsigned uint32 states stored exactly in float64, without int32 conversion.'), precision: 0 },
    { ...f('RNGArithmetic', 'IntegerOperand', [rng.signedProduct, rng.increment, rng.sum], 'Actual signed imul low32 product, increment and exact integer-valued sum in float64.'), precision: 0 },
    f('Uniform', 'Draw', [rng.uniform], 'Exact dyadic nextSeed/2^32, in [0,1); exactly one draw.'),
    ...integerTensor('SampledRow', 'Decision', [sampledRow], 'Compact class selected from the actual final CDF and draw.'),
    ...integerTensor('SampledID', 'Decision', [sampledID], 'Public ID at SampledRow; distinct from BaseNextID greedy metadata.'),
    f('SampledProbability', 'Decision', [sampledProbability], 'Stored FinalP gathered at SampledRow, never the base greedy probability.'),
  ];
  return snapshot({ classIDs, logits: z, scaled, base, rankCompact, rankIDs, topKMask, topKRunning, topKMass, topKP,
    nucleusCompact, nucleusIDs, nucleusBefore, nucleusRunning, nucleusCrossed, nucleusContinue, finalMask, finalRunning, finalMass, finalP,
    cdfCompact, cdfIDs, cdfBefore, cdfRunning, rng, selectedCDFIndex, sampledRow, sampledID, sampledProbability, candidateCount, positiveCount, fallback, tensors });
}
