import { finite, NumericalFault, stableSoftmax, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { feedForward } from '../../p07/model/ffn';
import { decoderTrace, type DecoderNative, type DecoderTrace } from './decoder';

export interface MoeState {
  topK: number; capacity: number;
  x00: number; x01: number; x10: number; x11: number; x20: number; x21: number;
  r0: number; r1: number; r2: number; b0: number; b1: number; b2: number;
  e0: number; e1: number; e2: number;
}
export interface MoeEvaluation {
  state: MoeState; output: TensorRecord; natives: DecoderNative[];
  tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['topK', 'capacity', 'x00', 'x01', 'x10', 'x11', 'x20', 'x21', 'r0', 'r1', 'r2', 'b0', 'b1', 'b2', 'e0', 'e1', 'e2'] as const;
const ROUTER_WEIGHTS = [1, 0, -1, 0, 1, -1];
const EXPERTS = [
  { B: 1, T: 1, f100: 1, f101: 0, f102: 1, f110: 0, f111: 1, f112: -1, fb10: 0, fb11: 0, fb12: 0, f200: 1, f201: 0, f210: 0, f211: 1, f220: 1, f221: 1, fb20: 0, fb21: 0 },
  { B: 1, T: 1, f100: 1, f101: 0, f102: 1, f110: 0, f111: 1, f112: -1, fb10: 0, fb11: 0, fb12: 0, f200: -1, f201: 0, f210: 0, f211: 2, f220: 0.5, f221: -0.5, fb20: 0, fb21: 0 },
  { B: 1, T: 1, f100: 1, f101: -1, f102: 1, f110: 1, f111: 1, f112: 0, fb10: 0, fb11: 0, fb12: 0, f200: 0.5, f201: 0.5, f210: 1, f211: -1, f220: 0, f221: 1, fb20: 0, fb21: 0 },
];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function positive(value: number, label: string): number {
  finite(value, label);
  if (value <= 0) invalid(`${label} must be positive.`);
  return value;
}
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance);
  record.dtype = 'int32'; record.precision = 0; return record;
}
export function moeState(value: unknown): MoeState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.some(name => name === key))) invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const s = Object.fromEntries(descriptors.map((descriptor, i) => {
    const word: unknown = descriptor!.value;
    if (typeof word !== 'number' || !Number.isFinite(word)) throw new NumericalFault('NONFINITE', `state.${RAW_FIELDS[i]} must be an actual finite number.`);
    return [RAW_FIELDS[i], word];
  }));
  for (const key of RAW_FIELDS) {
    const word = s[key];
    if (key === 'topK') {
      if (!Number.isInteger(word) || (word !== 1 && word !== 2)) invalid('topK must be an integer in {1,2}.');
    } else if (key === 'capacity') {
      if (!Number.isInteger(word) || word < 0 || word > 3) invalid('capacity must be an integer between 0 and 3.');
    } else {
      const bound = key.startsWith('x') || key.startsWith('b') ? 2 : 1;
      if (word < -bound || word > bound) invalid(`${key} must be between ${-bound} and ${bound}.`);
    }
  }
  return snapshot(s as unknown as MoeState);
}
export const moeTrace = decoderTrace;

export function evaluateMoe(value: unknown, trace: DecoderTrace, prefix: string): MoeEvaluation {
  const state = moeState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const K = state.topK, X = [state.x00, state.x01, state.x10, state.x11, state.x20, state.x21];
  const routerGains = [state.r0, state.r1, state.r2], biases = [state.b0, state.b1, state.b2], expertGains = [state.e0, state.e1, state.e2];
  const routerStages: number[] = [], logits: number[] = [], natives: DecoderNative[] = [];
  for (let t = 0; t < 3; t++) for (let expert = 0; expert < 3; expert++) {
    const x0 = X[2 * t], x1 = X[2 * t + 1], w0 = ROUTER_WEIGHTS[expert], w1 = ROUTER_WEIGHTS[3 + expert], gain = routerGains[expert], bias = biases[expert];
    const product0 = finite(x0 * w0, 'router product0'), product1 = finite(x1 * w1, 'router product1');
    const sum = finite(product0 + product1, 'router sum'), scaled = finite(sum * gain, 'router scaled'), logit = finite(scaled + bias, 'router logit');
    routerStages.push(product0, product1, sum, scaled, logit); logits.push(logit);
    trace.add(`${prefix}_router_${t}_${expert}`, `Router at token ${t}, expert ${expert}`, 'product0=x0*w0; product1=x1*w1; sum=product0+product1; scaled=sum*gain; logit=scaled+bias',
      'Compute both feature products, add them directly, multiply this expert router gain, then add its bias last. Zero coefficients and capacity zero do not skip work.',
      { t, expert, x0, x1, w0, w1, gain, bias }, { product0, product1, sum, scaled, logit });
  }
  const maxima: number[] = [], shifted: number[] = [], terms: number[] = [], denominators: number[] = [], probabilities: number[] = [];
  const ranking: number[] = [], selected: number[] = [], selectedProbabilities: number[] = [], selectedSums: number[] = [], gates: number[] = [];
  for (let t = 0; t < 3; t++) {
    const row = logits.slice(3 * t, 3 * t + 3), soft = stableSoftmax(row);
    positive(soft.denominator, 'router denominator');
    const shifts = row.map(logit => finite(logit - soft.max, 'router shifted logit'));
    for (let expert = 0; expert < 3; expert++) {
      positive(soft.terms[expert], 'router exp term'); positive(soft.probabilities[expert], 'router probability');
      natives.push({ id: `${prefix}_exp_${t}_${expert}`, kind: 'exp', input: shifts[expert], output: soft.terms[expert] });
    }
    maxima.push(soft.max); shifted.push(...shifts); terms.push(...soft.terms); denominators.push(soft.denominator); probabilities.push(...soft.probabilities);
    trace.add(`${prefix}_softmax_${t}`, `Full three-expert stable softmax at token ${t}`, 'max=Math.max(logits); term_e=exp(logit_e-max); denominator=((+0+term0)+term1)+term2; probability_e=term_e/denominator',
      'The unchanged stableSoftmax computes all three native exponentials before top-k or capacity. Saved shifts reconstruct its arguments from identical immutable operands; this is a functional witness, not physical interception.',
      { t, logit0: row[0], logit1: row[1], logit2: row[2] },
      { max: soft.max, shifted0: shifts[0], term0: soft.terms[0], shifted1: shifts[1], term1: soft.terms[1], shifted2: shifts[2], term2: soft.terms[2], denominator: soft.denominator, probability0: soft.probabilities[0], probability1: soft.probabilities[1], probability2: soft.probabilities[2] });
    const order = [0, 1, 2].sort((a, b) => row[a] > row[b] ? -1 : row[a] < row[b] ? 1 : a - b);
    ranking.push(...order);
    trace.add(`${prefix}_rank_${t}`, `Rank actual computed logits at token ${t}`, 'descending computed logit; exact ties ascending expert ID',
      'Compare saved finite logits directly with greater/less. Rounded probabilities and display decimals never choose an expert.',
      { t, logit0: row[0], logit1: row[1], logit2: row[2] }, { expert0: order[0], expert1: order[1], expert2: order[2] });
    let selectedSum = 0;
    for (let rank = 0; rank < K; rank++) {
      const expert = order[rank], probability = soft.probabilities[expert], previous = selectedSum;
      selected.push(expert); selectedProbabilities.push(probability); selectedSum = finite(previous + probability, 'selected probability sum');
      trace.add(`${prefix}_selectedSum_${t}_${rank}`, `Selected-probability fold at token ${t}, rank ${rank}`, 'sum=previous+probability',
        'Start from literal +0 and add selected full-softmax probabilities in rank order before any admission decision.',
        { t, rank, expert, previous, probability }, { sum: selectedSum });
    }
    positive(selectedSum, 'selected probability sum'); selectedSums.push(selectedSum);
    for (let rank = 0; rank < K; rank++) {
      const expert = order[rank], probability = selectedProbabilities[t * K + rank], gate = positive(probability / selectedSum, 'selected gate');
      gates.push(gate);
      trace.add(`${prefix}_gate_${t}_${rank}`, `Pre-drop gate at token ${t}, rank ${rank}`, 'gate=probability/selectedSum',
        'Divide the saved selected probability by the completed selected-probability sum. Do not replace this operation with a selected-only softmax or renormalize after drops.',
        { t, rank, expert, probability, selectedSum }, { gate });
    }
  }
  const loads = [0, 0, 0], admitted: number[] = [], slots: number[] = [], tokenAccepted: number[] = [], tokenDropped: number[] = [], fullyLost: number[] = [], partiallyDropped: number[] = [];
  const keptMass: number[] = [], lostMass: number[] = [], invocationTensors: TensorRecord[] = [], invocationPrefixes: string[] = [];
  const postGain = new Map<number, number[]>();
  for (let t = 0; t < 3; t++) {
    let kept = 0, lost = 0, accepted = 0;
    for (let rank = 0; rank < K; rank++) {
      const index = t * K + rank, expert = selected[index], gate = gates[index], countBefore = loads[expert], keep = countBefore < state.capacity;
      const slot = keep ? countBefore : -1, keptBefore = kept, lostBefore = lost;
      if (keep) { loads[expert]++; accepted++; kept = finite(keptBefore + gate, 'kept gate mass'); }
      else lost = finite(lostBefore + gate, 'lost gate mass');
      admitted.push(keep ? 1 : 0); slots.push(slot);
      trace.add(`${prefix}_dispatch_${t}_${rank}`, `Admission at token ${t}, rank ${rank}, expert ${expert}`, 'admitted=countBefore<capacity; slot=admitted?countBefore:-1; increment only admitted expert; fold kept or lost gate separately',
        'Visit tokens then ranks. Capacity counts assignments per expert; rejection does not increment load, reroute, add a residual or redistribute a gate.',
        { t, rank, expert, capacity: state.capacity, countBefore, gate, keptBefore, lostBefore }, { admitted: keep ? 1 : 0, slot, countAfter: loads[expert], keptMass: kept, lostMass: lost });
      if (!keep) continue;
      const call = `${prefix}_t${t}_r${rank}_e${expert}_s${slot}`, sourceOffset = 2 * t, x0 = X[sourceOffset], x1 = X[sourceOffset + 1];
      invocationPrefixes.push(call);
      trace.add(`${call}_context`, `Dispatch original token ${t}, rank ${rank} to expert ${expert}, slot ${slot}`, 'localX[0,0,0]=X[sourceOffset]; localX[0,0,1]=X[sourceOffset+1]',
        'Original token/rank/expert/slot identify this invocation. The unchanged feedForward uses a separate local batch 0 and local token 0; its local t is never the original token index.',
        { originalToken: t, rank, expert, slot, sourceOffset, localB: 0, localT: 0, x0, x1 }, { localX0: x0, localX1: x1 });
      const input = tensor(`${call}_Input`, [1, 1, 2], ['B', 'T', 'D'], [x0, x1], 'Exact original token feature words copied to local B=1,T=1,D=2; context records the original token, rank, expert and admitted slot.');
      const ff = feedForward(EXPERTS[expert], input, trace, `${call}_ffn`);
      const detached = ff.tensors.map(record => snapshot({ ...record, id: `${call}_ffn_${record.id}` }));
      const values: number[] = [];
      for (let d = 0; d < 2; d++) {
        const value = ff.output.values[d] as number, gain = expertGains[expert], scaled = finite(value * gain, 'expert postgain'); values.push(scaled);
        trace.add(`${call}_gain_${d}`, `Post-output expert gain at original token ${t}, rank ${rank}, feature ${d}`, 'scaled=value*gain',
          'Multiply the actual completed M3 expert output by its gain after all hidden/output products, ReLUs and biases. A zero gain still follows a full admitted expert invocation.',
          { t, rank, expert, slot, d, value, gain }, { scaled });
      }
      postGain.set(index, values);
      invocationTensors.push(
        integers(`${call}_Context`, [7], ['ContextField'], [t, rank, expert, slot, sourceOffset, 0, 0], 'Original token,rank,expert,slot,sourceOffset,localB,localT in that order; local B/T indices are 0, not original token IDs.'),
        input, ...detached,
        tensor(`${call}_PostGain`, [1, 1, 2], ['B', 'T', 'D'], values, 'Actual completed expert F words multiplied by the selected expert post-output gain; no gain moved into weights or before ReLU.'),
      );
    }
    tokenAccepted.push(accepted); tokenDropped.push(K - accepted); fullyLost.push(accepted === 0 ? 1 : 0); partiallyDropped.push(accepted > 0 && accepted < K ? 1 : 0);
    keptMass.push(kept); lostMass.push(lost);
  }
  const Y: number[] = [], contributions = Array<number>(3 * K * 2).fill(0);
  for (let t = 0; t < 3; t++) for (let d = 0; d < 2; d++) {
    let running = 0;
    for (let rank = 0; rank < K; rank++) {
      const index = t * K + rank, expert = selected[index], previous = running;
      if (admitted[index] === 1) {
        const expertOutput = postGain.get(index)![d], gate = gates[index], contribution = finite(gate * expertOutput, 'gated contribution');
        running = finite(previous + contribution, 'MoE combine'); contributions[2 * index + d] = contribution;
        trace.add(`${prefix}_combine_${t}_${d}_${rank}`, `Combine token ${t}, feature ${d}, rank ${rank}`, 'contribution=gate*expertOutput; value=previous+contribution',
          'Use the original pre-drop gate and the saved postgain output of this admitted invocation. Start each output coordinate at +0 and fold ranks in order.',
          { t, rank, expert, d, admitted: 1, gate, expertOutput, previous }, { contribution, value: running });
      } else {
        const contribution = 0; running = finite(previous + contribution, 'MoE dropped combine');
        trace.add(`${prefix}_combine_${t}_${d}_${rank}`, `Dropped contribution at token ${t}, feature ${d}, rank ${rank}`, 'contribution=+0 (drop policy); value=previous+contribution',
          'This literal +0 is a dropped message policy, not a computed expert output. No MLP or multiplication by an unevaluated expert result occurs.',
          { t, rank, expert, d, admitted: 0, previous }, { contribution, value: running });
      }
    }
    Y.push(running);
  }
  const counts = [3 * K, tokenAccepted.reduce((a, b) => a + b, 0), tokenDropped.reduce((a, b) => a + b, 0), fullyLost.reduce((a, b) => a + b, 0), partiallyDropped.reduce((a, b) => a + b, 0)];
  const assignmentShape = [3, K], assignmentAxes = ['T', 'Rank'];
  const output = tensor(`${prefix}_Y`, [1, 3, 2], ['B', 'T', 'D'], Y, 'Actual per-original-token branch output, +0 then rank-ordered admitted gated messages and explicit dropped-policy +0 additions. No residual or fallback.');
  const tensors = [
    tensor(`${prefix}_Raw`, [17], ['RawField'], RAW_FIELDS.map(key => state[key]), 'Captured raw17 in rawFields order; topK/capacity are VALUE, all other raw cells WORD including -0.'),
    tensor(`${prefix}_X`, [1, 3, 2], ['B', 'T', 'D'], X, 'Six actual raw input feature words in original token order; no lookup or token reordering.'),
    tensor(`${prefix}_RouterWeights`, [2, 3], ['D', 'Expert'], ROUTER_WEIGHTS, 'Fixed row-feature router matrix [[1,+0,-1],[+0,1,-1]]; gains are applied after both products and their direct sum.'),
    tensor(`${prefix}_RouterGains`, [3], ['Expert'], routerGains, 'Actual r0,r1,r2 postprojection gain words.'),
    tensor(`${prefix}_RouterBiases`, [3], ['Expert'], biases, 'Actual b0,b1,b2 words, added after router gain.'),
    tensor(`${prefix}_ExpertGains`, [3], ['Expert'], expertGains, 'Actual e0,e1,e2 post-output gain words, including unused experts.'),
    tensor(`${prefix}_ExpertW1`, [3, 2, 3], ['Expert', 'D', 'HiddenFeature'], EXPERTS.flatMap(s => [s.f100, s.f101, s.f102, s.f110, s.f111, s.f112]), 'All three fixed meaningful M3 expert W1 banks in row-feature storage, including unselected experts.'),
    tensor(`${prefix}_ExpertB1`, [3, 3], ['Expert', 'HiddenFeature'], EXPERTS.flatMap(s => [s.fb10, s.fb11, s.fb12]), 'All three fixed hidden bias banks; every coordinate is literal +0 and is added last.'),
    tensor(`${prefix}_ExpertW2`, [3, 3, 2], ['Expert', 'HiddenFeature', 'D'], EXPERTS.flatMap(s => [s.f200, s.f201, s.f210, s.f211, s.f220, s.f221]), 'All three fixed output banks; all three hidden products and ordered running sums remain real work.'),
    tensor(`${prefix}_ExpertB2`, [3, 2], ['Expert', 'D'], EXPERTS.flatMap(s => [s.fb20, s.fb21]), 'All three fixed output bias banks, literal +0 added after three products and running sums.'),
    tensor(`${prefix}_RouterStages`, [1, 3, 3, 5], ['B', 'T', 'Expert', 'RouterField'], routerStages, 'Actual product0,product1,sum,scaled,logit in token/expert order.'),
    tensor(`${prefix}_Logits`, [1, 3, 3], ['B', 'T', 'Expert'], logits, 'Actual computed finite router logits; these words alone determine expert ranking.'),
    tensor(`${prefix}_Maxima`, [3], ['T'], maxima, 'Actual Math.max-selected full-row maxima, including its +0 preference.'),
    tensor(`${prefix}_Shifted`, [1, 3, 3], ['B', 'T', 'Expert'], shifted, 'Functional native-argument witnesses: the identical immutable logit-minus-max subtraction used by unchanged stableSoftmax, without another exp.'),
    tensor(`${prefix}_Terms`, [1, 3, 3], ['B', 'T', 'Expert'], terms, 'All nine actual native exp outputs, including capacity zero.'),
    tensor(`${prefix}_Denominators`, [3], ['T'], denominators, 'Actual stableSoftmax denominators from +0 then term0,term1,term2 in expert order.'),
    tensor(`${prefix}_Probabilities`, [1, 3, 3], ['B', 'T', 'Expert'], probabilities, 'Full three-expert probabilities before top-k selection or capacity.'),
    integers(`${prefix}_Ranking`, [3, 3], ['T', 'Rank'], ranking, 'All expert IDs sorted by descending actual computed logits and exact lower-ID ties.'),
    integers(`${prefix}_SelectedExperts`, assignmentShape, assignmentAxes, selected, 'First topK distinct expert IDs from each full computed-logit ranking.'),
    tensor(`${prefix}_SelectedProbabilities`, assignmentShape, assignmentAxes, selectedProbabilities, 'Unchanged selected full-softmax probability words in token/rank order.'),
    tensor(`${prefix}_SelectedSums`, [3], ['T'], selectedSums, 'Completed +0 rank folds over selected full probabilities, before admission.'),
    tensor(`${prefix}_Gates`, assignmentShape, assignmentAxes, gates, 'Actual selected probability divided by selected sum before capacity; never renormalized after drops.'),
    integers(`${prefix}_Admitted`, assignmentShape, assignmentAxes, admitted, '1 if this token/rank assignment was admitted, 0 if capacity dropped it; not an expert-output value.'),
    integers(`${prefix}_Slots`, assignmentShape, assignmentAxes, slots, 'Per-expert zero-based admitted slot; -1 means dropped and allocates no slot.'),
    ...invocationTensors,
    integers(`${prefix}_Loads`, [3], ['Expert'], loads, 'Final per-expert admitted assignment counts, reset for every evaluation.'),
    integers(`${prefix}_TokenAccepted`, [3], ['T'], tokenAccepted, 'Number of admitted assignments for each original token.'),
    integers(`${prefix}_TokenDropped`, [3], ['T'], tokenDropped, 'Number of dropped selected assignments for each original token.'),
    integers(`${prefix}_FullyLost`, [3], ['T'], fullyLost, '1 exactly when no assignment was admitted for this token; zero output alone does not establish loss.'),
    integers(`${prefix}_PartiallyDropped`, [3], ['T'], partiallyDropped, '1 exactly when some but not all selected assignments were dropped.'),
    tensor(`${prefix}_KeptMass`, [3], ['T'], keptMass, 'Independent +0 rank fold of admitted pre-drop gates; not computed as one minus lost mass.'),
    tensor(`${prefix}_LostMass`, [3], ['T'], lostMass, 'Independent +0 rank fold of dropped pre-drop gates; not a quality, norm or probability of failure.'),
    tensor(`${prefix}_GatedContributions`, [1, 3, K, 2], ['B', 'T', 'Rank', 'D'], contributions, 'Admitted gate times saved postgain output; dropped cells are literal +0 policy messages, not computed expert outputs.'),
    output,
    integers(`${prefix}_Counts`, [5], ['CountField'], counts, 'Selected assignments,accepted assignments,dropped assignments,fully lost tokens,partially dropped tokens in that order.'),
    tensor(`${prefix}_NativeArguments`, [9, 2], ['Native', 'NativeField'], natives.flatMap(leaf => [leaf.input, leaf.output]), 'Actual exp argument functional witnesses and actual exp outputs in token/expert occurrence order; no native call during serialization.'),
    integers(`${prefix}_NativeKinds`, [9], ['Native'], natives.map(() => 1), 'Native kind code exp=1 for all nine occurrences; no sqrt occurs.'),
  ];
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS], routerFields: ['product0', 'product1', 'sum', 'scaled', 'logit'],
    contextFields: ['originalToken', 'rank', 'expert', 'slot', 'sourceOffset', 'localB', 'localT'],
    countFields: ['selectedAssignments', 'acceptedAssignments', 'droppedAssignments', 'fullyLostTokens', 'partiallyDroppedTokens'],
    nativeIds: natives.map(leaf => leaf.id), nativeKinds: natives.map(leaf => leaf.kind), nativeFields: ['input', 'output'], invocationPrefixes,
    inputPolicy: 'Exact raw17 own data fields on a plain/null-prototype object: all descriptors, then all finite actual numbers, then domains in raw order, then ASCII prefix. Validate unused values even at capacity zero; no coercion, clamp, default merge or getter call.',
    architecturePolicy: 'Isolated hand-set MoE branch B1,T3,D2,E3,M3. Router has two products, direct sum, per-expert gain, bias last. Full stable three-expert softmax precedes top-k. Each admitted assignment alone calls the unchanged lower p07 feedForward with B1,T1 and the complete M3 bank.',
    routingPolicy: 'Rank actual computed logits descending and exact ties by lowest expert ID. Fold selected full probabilities from +0 in rank order, then divide each by that completed sum before capacity. No sorting rounded probabilities or selected-only softmax substitution.',
    capacityPolicy: 'Reset expert loads each evaluation; visit token then rank. Admit if that expert load is below capacity, allocate its old count as slot and increment only on admission. No reroute, fallback, implicit residual or post-drop redistribution. Fully lost means no admitted assignment, not merely a zero vector.',
    invocationPolicy: 'Only accepted invocations have Context, Input, detached namespaced unchanged W1,b1,Z,Hidden,W2,b2,F tensors and PostGain. Prefix records original token/rank/expert/slot; unchanged FFN frames use local b=0,t=0. No unselected or dropped hidden/output tensor is fabricated.',
    combinePolicy: 'Complete every admitted M3 affine/ReLU/affine before multiplying expert post-output gain. For each original token and feature start +0 and fold selected ranks: admitted gate times saved postgain output, dropped literal +0 message, then addition. Keep and lost gate masses are separate +0 rank folds.',
    nativePolicy: 'Exactly nine actual stableSoftmax exp calls in token/expert order at every valid capacity, including zero; no sqrt/log. Returned max/terms/denominator/probabilities are actual helper values. Argument witnesses repeat identical immutable-operand subtractions; no physical interception and no native call during projection or serialization.',
    nativeAdmissionPolicy: 'Future independent admission binds each native ID/kind/WORD input before positive finite output and CAP4 distance from independent RN-even exp, argument [-256,0]; exp(0) must be exact +1. Actual router shifts lie in [-12,0]. This declared policy is not executed evidence or a libm WORD-parity claim.',
    zeroPolicy: 'Every floating operand, intermediate and copy retains binary64 WORD including -0. Only raw topK/capacity and explicit dimensions, IDs, indices, decisions, slots, loads and source counts use VALUE. Structural drop contributions and accumulator initializers are literal +0. ReLU uses unchanged Math.max(+0,z).',
    limitsPolicy: 'Untrained fixed toy; forward only. No attention, residual, load-balancing loss, gradients, training, sampling, model API, measured speed or quality claim. Capacity counts assignments, not features; discarded signed messages can remove cancellation. All runtime validation remains deferred.',
    provenance: 'Signed IV62 owner-selected meaningful M3/raw17 model, distinct from the independent preparation paper M2 candidate. Hand-set banks, no external dataset or model.',
  };
  const saved = snapshot({ state, natives, tensors, texts });
  return Object.freeze({ state: saved.state, output: saved.tensors[tensors.indexOf(output)], natives: saved.natives, tensors: saved.tensors, texts: saved.texts });
}
