import { finite, NumericalFault, stableSoftmax, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decoderTrace, type DecoderNative, type DecoderTrace } from './decoder';

export interface GroupState {
  Hq: number; Hkv: number; elementBytes: number;
  q0: number; q1: number; q2: number; q3: number;
  k0: number; k1: number; k2: number; k3: number;
  v0: number; v1: number; v2: number; v3: number;
  key0: number; key1: number;
}
export interface GroupEvaluation {
  state: GroupState; output: TensorRecord; natives: DecoderNative[];
  tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['Hq', 'Hkv', 'elementBytes', 'q0', 'q1', 'q2', 'q3', 'k0', 'k1', 'k2', 'k3', 'v0', 'v1', 'v2', 'v3', 'key0', 'key1'];
const X = [1, 0, 0, 1];
const WQ = [1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, -1, 1, -1];
const WK = [1, 0, 0, 1, 1, 1, 1, -1, 1, 0, -1, 1, 0, 1, 1, 0];
const WV = [1, 0, 0, 1, 2, 0, 0, 2, 1, 2, 2, -1, -1, 1, 1, 1];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
export function groupState(value: unknown): GroupState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key))) invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const s: Record<string, number> = {};
  descriptors.forEach((descriptor, i) => {
    const word = descriptor!.value, key = RAW_FIELDS[i];
    if (typeof word !== 'number' || !Number.isFinite(word)) throw new NumericalFault('NONFINITE', `state.${key} must be an actual finite number.`);
    s[key] = word;
  });
  for (const key of RAW_FIELDS) {
    const word = s[key];
    if (key === 'Hq' || key === 'Hkv') {
      if (!Number.isInteger(word) || word < 1 || word > 4) invalid(`${key} must be an integer from 1 to 4.`);
    } else if (key === 'elementBytes') {
      if (word !== 2 && word !== 4 && word !== 8) invalid('elementBytes must be exactly 2, 4 or 8.');
    } else if (key === 'key0' || key === 'key1') {
      if (!Number.isInteger(word) || word < 0 || word > 1) invalid(`${key} must be an integer from 0 to 1.`);
    } else if (word < -1 || word > 1) invalid(`${key} must be between -1 and 1.`);
  }
  if (s.Hkv > s.Hq || s.Hq % s.Hkv !== 0) invalid('Hq must be divisible by Hkv, with Hkv no greater than Hq.');
  return snapshot(s as unknown as GroupState);
}
export const groupTrace = decoderTrace;
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance); record.dtype = 'int32'; record.precision = 0; return record;
}

export function evaluateGrouped(value: unknown, trace: DecoderTrace, prefix: string): GroupEvaluation {
  const state = groupState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const { Hq, Hkv, elementBytes } = state, keyBits = [state.key0, state.key1], allowed: number[] = [];
  for (let h = 0; h < Hq; h++) for (let i = 0; i < 2; i++) {
    let count = 0;
    for (let j = 0; j < 2; j++) {
      const decision = keyBits[j] === 1 && j <= i; allowed.push(decision ? 1 : 0);
      if (decision) count++;
    }
    if (!count) throw new NumericalFault('FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');
  }
  const groupWidth = Hq / Hkv, groups: number[] = [], natives: DecoderNative[] = [];
  for (let h = 0; h < Hq; h++) {
    const group = Math.floor(h / groupWidth); groups.push(group);
    trace.add(`${prefix}_map_${h}`, `Query head ${h}: contiguous KV group`, 'group=floor(h/groupWidth); groupWidth=Hq/Hkv',
      'Both the key and value lookup use this same group. Every query head retains its own score, probability and output path.',
      { h, Hq, Hkv, groupWidth }, { group });
  }
  function project(kind: 'q' | 'k' | 'v', count: number, bank: number[], gains: number[]) {
    const values: number[] = [], evidence: number[] = [];
    for (let n = 0; n < count; n++) for (let i = 0; i < 2; i++) for (let d = 0; d < 2; d++) {
      const x0 = X[2 * i], x1 = X[2 * i + 1], w0 = bank[4 * n + d], w1 = bank[4 * n + 2 + d], gain = gains[n];
      const product0 = finite(x0 * w0, 'grouped projection product0'), product1 = finite(x1 * w1, 'grouped projection product1');
      const unscaled = finite(product0 + product1, 'grouped projection sum'), word = finite(unscaled * gain, 'grouped projection gain');
      values.push(word); evidence.push(product0, product1, unscaled, word);
      trace.add(`${prefix}_${kind}_${n}_${i}_${d}`, `${kind.toUpperCase()} projection ${n}, position ${i}, feature ${d}`, 'product0=x0*w0; product1=x1*w1; unscaled=product0+product1; value=unscaled*gain',
        'Project the same basis source through this disclosed matrix, then apply its gain. Both products and their direct sum execute even for zero entries; gain is never moved into the weights.',
        { n, i, d, x0, x1, w0, w1, gain }, { product0, product1, unscaled, value: word });
    }
    return { values, evidence };
  }
  const q = project('q', Hq, WQ, [state.q0, state.q1, state.q2, state.q3]);
  const k = project('k', Hkv, WK, [state.k0, state.k1, state.k2, state.k3]);
  const v = project('v', Hkv, WV, [state.v0, state.v1, state.v2, state.v3]);
  const divisor = finite(Math.sqrt(2), 'grouped sqrt');
  natives.push({ id: `${prefix}_sqrt`, kind: 'sqrt', input: 2, output: divisor });
  trace.add(`${prefix}_sqrt`, 'One shared square root of the key width', 'divisor=sqrt(Dk)',
    'Dk is two for every head. This one actual native square root supplies every score division; neither query-head nor KV-group count changes its argument.',
    { Dk: 2 }, { divisor });
  const scoreEvidence: number[] = [], scores: number[] = [];
  for (let h = 0; h < Hq; h++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const g = groups[h], q0 = q.values[(h * 2 + i) * 2], q1 = q.values[(h * 2 + i) * 2 + 1];
    const k0 = k.values[(g * 2 + j) * 2], k1 = k.values[(g * 2 + j) * 2 + 1];
    const product0 = finite(q0 * k0, 'grouped score product0'), product1 = finite(q1 * k1, 'grouped score product1');
    const dot = finite(product0 + product1, 'grouped score dot'), score = finite(dot / divisor, 'grouped score');
    scoreEvidence.push(product0, product1, dot); scores.push(score);
    trace.add(`${prefix}_score_${h}_${i}_${j}`, `Head ${h}, query ${i}, key ${j}: score from group ${g}`, 'product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor',
      'Read the original shared key cache by group index. Compute both products, the direct sum and division for every key, including forbidden future or padded keys.',
      { h, g, i, j, q0, q1, k0, k1, Dk: 2, divisor }, { product0, product1, dot, score });
  }
  const maxima: number[] = [], shifted: number[] = [], allowedCoordinates: number[] = [], terms: number[] = [], denominators: number[] = [], probabilities: number[] = [];
  for (let h = 0; h < Hq; h++) for (let i = 0; i < 2; i++) {
    const offset = (h * 2 + i) * 2, rowScores = scores.slice(offset, offset + 2), rowAllowed = allowed.slice(offset, offset + 2).map(word => word === 1);
    const row = stableSoftmax(rowScores, rowAllowed), shiftedFields: Record<string, number> = {};
    for (let j = 0; j < 2; j++) if (rowAllowed[j]) {
      // Repeat the unchanged primitive's subtraction on identical immutable operands; this is a functional argument witness.
      const argument = finite(rowScores[j] - row.max, 'grouped shifted score');
      shifted.push(argument); allowedCoordinates.push(h, i, j); shiftedFields[`shifted${j}`] = argument;
      natives.push({ id: `${prefix}_exp_${h}_${i}_${j}`, kind: 'exp', input: argument, output: row.terms[j] });
    }
    maxima.push(row.max); terms.push(...row.terms); denominators.push(row.denominator); probabilities.push(...row.probabilities);
    trace.add(`${prefix}_row_${h}_${i}`, `Head ${h}, query ${i}: causal stable probabilities`, 'max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=(+0+term0)+term1; probability[j]=term[j]/denominator',
      'The unchanged stableSoftmax selects the allowed maximum, preserving Math.max zero ties, and evaluates only allowed exponentials in key order. Saved shifted fields repeat its immutable subtraction as a functional witness; masked fields and native leaves are absent. Structural masked terms and probabilities are +0.',
      { h, g: groups[h], i, score0: rowScores[0], score1: rowScores[1], allowed0: allowed[offset], allowed1: allowed[offset + 1] },
      { max: row.max, ...shiftedFields, term0: row.terms[0], term1: row.terms[1], denominator: row.denominator, probability0: row.probabilities[0], probability1: row.probabilities[1] });
  }
  const weightedProducts: number[] = [], weightedPartials: number[] = [], headValues: number[] = [];
  for (let h = 0; h < Hq; h++) for (let i = 0; i < 2; i++) {
    const sums = [0, 0], g = groups[h];
    for (let j = 0; j < 2; j++) for (let d = 0; d < 2; d++) {
      const probability = probabilities[(h * 2 + i) * 2 + j], word = v.values[(g * 2 + j) * 2 + d], previous = sums[d];
      const product = finite(probability * word, 'grouped weighted product'), sum = finite(previous + product, 'grouped weighted sum');
      sums[d] = sum; weightedProducts.push(product); weightedPartials.push(sum);
      trace.add(`${prefix}_weighted_${h}_${i}_${j}_${d}`, `Head ${h}, query ${i}, key ${j}, value feature ${d}`, 'product=probability*value; sum=previous+product',
        'Each feature accumulator starts at literal +0. Every key product and addition executes, including masked probability times a negative value and its possible -0 product.',
        { h, g, i, j, d, probability, value: word, previous }, { product, sum });
    }
    headValues.push(...sums);
  }
  const joined: number[] = [];
  for (let i = 0; i < 2; i++) for (let h = 0; h < Hq; h++) for (let d = 0; d < 2; d++) {
    const sourceOffset = (h * 2 + i) * 2 + d, destinationOffset = (i * Hq + h) * 2 + d, word = headValues[sourceOffset];
    joined[destinationOffset] = word;
    trace.add(`${prefix}_join_${i}_${h}_${d}`, `Query ${i}: copy head ${h}, feature ${d} into the join`, 'Joined[(i*Hq+h)*2+d]=HeadOutputs[(h*2+i)*2+d]',
      'Move the head axis beside its value-feature axis and copy into h*Dv+d. All Hq heads remain; no sum, average, output projection or expanded KV cache is constructed.',
      { i, h, d, sourceOffset, destinationOffset, value: word }, { value: word });
  }
  const keyElements = 1 * 2 * Hkv * 2, valueElements = 1 * 2 * Hkv * 2, totalElements = keyElements + valueElements;
  const logicalBytes = totalElements * elementBytes, queryElements = 1 * 2 * Hq * 2, scoreCells = 1 * Hq * 2 * 2;
  const cacheCounts = [keyElements, valueElements, totalElements, logicalBytes, queryElements, scoreCells];
  trace.add(`${prefix}_cache`, 'Count one layer of logical key and value payload', 'keyElements=B*Tk*Hkv*Dk; valueElements=B*Tk*Hkv*Dv; totalElements=keyElements+valueElements; logicalBytes=totalElements*elementBytes; queryElements=B*Tq*Hq*Dk; scoreCells=B*Hq*Tq*Tk',
    'Add K and V once before multiplying by the analytical byte assumption. Q activations and score cells are separate counts, excluded from cache payload. Binary64 arithmetic and actual allocation do not change with elementBytes.',
    { B: 1, Tq: 2, Tk: 2, Hq, Hkv, Dk: 2, Dv: 2, elementBytes }, { keyElements, valueElements, totalElements, logicalBytes, queryElements, scoreCells });
  const scoreShape = [1, Hq, 2, 2], scoreAxes = ['B', 'Hq', 'Tq', 'Tk'];
  const joinedTensor = tensor(`${prefix}_Joined`, [1, 2, Hq * 2], ['B', 'Tq', 'JoinedFeature'], joined, 'Indexed copies of all head-output coordinates in token,query-head,value-feature order; no output projection.');
  const tensors = [
    tensor(`${prefix}_Raw`, [17], ['RawField'], RAW_FIELDS.map(key => (state as unknown as Record<string, number>)[key]), 'Captured raw17 in declared order. Choices use VALUE; all twelve gain words, including inactive gains and -0, use WORD.'),
    tensor(`${prefix}_X`, [1, 2, 2], ['B', 'T', 'Din'], X, 'Fixed basis-feature source rows [1,+0],[+0,1]; this same source feeds all projections.'),
    tensor(`${prefix}_WQBank`, [4, 2, 2], ['QueryHeadBank', 'Din', 'Dk'], WQ, 'All four hand-set query matrices, row-feature orientation, including inactive heads; every structural zero is literal +0.'),
    tensor(`${prefix}_WKBank`, [4, 2, 2], ['KVGroupBank', 'Din', 'Dk'], WK, 'All four hand-set key matrices, including inactive groups; active groups are projected once, not once per query head.'),
    tensor(`${prefix}_WVBank`, [4, 2, 2], ['KVGroupBank', 'Din', 'Dv'], WV, 'All four hand-set value matrices, including inactive groups; these are weights, not retained KV payload.'),
    integers(`${prefix}_HeadToGroup`, [Hq], ['Hq'], groups, 'Uniform contiguous mapping floor(h/(Hq/Hkv)); both key and value caches use this index.'),
    tensor(`${prefix}_QProjection`, [Hq, 2, 2, 4], ['Hq', 'Tq', 'Dk', 'ProjectionField'], q.evidence, 'Actual product0,product1,unscaled,value for every active query coordinate, in h,i,d order.'),
    tensor(`${prefix}_KProjection`, [Hkv, 2, 2, 4], ['Hkv', 'Tk', 'Dk', 'ProjectionField'], k.evidence, 'Actual product0,product1,unscaled,value for every active key coordinate, in g,j,d order.'),
    tensor(`${prefix}_VProjection`, [Hkv, 2, 2, 4], ['Hkv', 'Tk', 'Dv', 'ProjectionField'], v.evidence, 'Actual product0,product1,unscaled,value for every active value coordinate, in g,j,d order.'),
    tensor(`${prefix}_Q`, [1, Hq, 2, 2], ['B', 'Hq', 'Tq', 'Dk'], q.values, 'Actual projected and post-gain queries; every active query head remains independent of KV sharing.'),
    tensor(`${prefix}_KCache`, [1, Hkv, 2, 2], ['B', 'Hkv', 'Tk', 'Dk'], k.values, 'Original active shared key storage, exactly 4*Hkv words. No Hq-expanded key cache exists.'),
    tensor(`${prefix}_VCache`, [1, Hkv, 2, 2], ['B', 'Hkv', 'Tk', 'Dv'], v.values, 'Original active shared value storage, exactly 4*Hkv words. No Hq-expanded value cache exists.'),
    tensor(`${prefix}_ScoreEvidence`, [Hq, 2, 2, 3], ['Hq', 'Tq', 'Tk', 'ScoreField'], scoreEvidence, 'Actual product0,product1,dot for all score cells, including forbidden cells; direct two-product sum.'),
    tensor(`${prefix}_Scores`, scoreShape, scoreAxes, scores, 'Every actual dot divided by the one saved sqrt(Dk) word, in h,i,j order.'),
    integers(`${prefix}_Allowed`, scoreShape, scoreAxes, allowed, 'Allowed=1 iff the key bit is one and j<=i. Padding affects keys only; no query or head is removed.'),
    tensor(`${prefix}_RowMaxima`, [1, Hq, 2], ['B', 'Hq', 'Tq'], maxima, 'Actual unchanged stableSoftmax Math.max over allowed scores, including its +0 preference on zero ties.'),
    integers(`${prefix}_AllowedCoordinates`, [shifted.length, 3], ['AllowedCell', 'IndexField'], allowedCoordinates, 'h,i,j of each allowed shifted argument and exp occurrence, in h,i,j order; no forbidden placeholder.'),
    tensor(`${prefix}_Shifted`, [shifted.length], ['AllowedCell'], shifted, 'Functional exp-argument witnesses from identical immutable score-minus-max operands; no physical interception or masked entry.'),
    tensor(`${prefix}_Terms`, scoreShape, scoreAxes, terms, 'Actual stableSoftmax exp outputs at allowed cells and literal +0 terms at masked cells.'),
    tensor(`${prefix}_Denominators`, [1, Hq, 2], ['B', 'Hq', 'Tq'], denominators, 'Actual stableSoftmax reduction (+0+term0)+term1, including each masked +0 addition.'),
    tensor(`${prefix}_Probabilities`, scoreShape, scoreAxes, probabilities, 'Actual unchanged term/denominator words; masked probabilities are structural +0, never renormalized in a view.'),
    tensor(`${prefix}_WeightedProducts`, [Hq, 2, 2, 2], ['Hq', 'Tq', 'Tk', 'Dv'], weightedProducts, 'Actual probability*sharedValue for every h,i,j,d, including masked signed-zero products; B=1 omitted.'),
    tensor(`${prefix}_WeightedPartials`, [Hq, 2, 2, 2], ['Hq', 'Tq', 'Tk', 'Dv'], weightedPartials, 'Actual previous+product after every h,i,j,d operation, from separate literal +0 feature accumulators; B=1 omitted.'),
    tensor(`${prefix}_HeadOutputs`, [1, Hq, 2, 2], ['B', 'Hq', 'Tq', 'Dv'], headValues, 'Final key1 partials copied per head,query,value-feature; no head averaging.'),
    joinedTensor,
    integers(`${prefix}_CacheCounts`, [6], ['CacheField'], cacheCounts, 'keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells; exact analytical counts, not measured resident memory or traffic.'),
    tensor(`${prefix}_NativeArguments`, [natives.length, 2], ['Native', 'NativeField'], natives.flatMap(leaf => [leaf.input, leaf.output]), 'Saved native input,output pairs in occurrence order: one sqrt, then allowed exp leaves. Serialization performs no native math.'),
    integers(`${prefix}_NativeKinds`, [natives.length], ['Native'], natives.map(leaf => leaf.kind === 'sqrt' ? 0 : 1), 'Native kind codes in occurrence order: sqrt=0,exp=1.'),
  ];
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS], projectionFields: ['product0', 'product1', 'unscaled', 'value'], scoreFields: ['product0', 'product1', 'dot'],
    allowedCoordinateFields: ['h', 'i', 'j'], cacheFields: ['keyElements', 'valueElements', 'totalElements', 'logicalBytes', 'queryElements', 'scoreCells'],
    nativeIds: natives.map(leaf => leaf.id), nativeKinds: natives.map(leaf => leaf.kind), nativeFields: ['input', 'output'],
    mappingPolicy: 'Hq and Hkv each range from one to four with Hq divisible by Hkv. Both K and V use floor(h/(Hq/Hkv)); modulo would change fixed head identities for GQA4/2. Hq=Hkv=1 is the coincident single-head endpoint.',
    projectionPolicy: 'One fixed basis source, all four disclosed matrices in each weight bank, then twelve independently editable post-projection gains. Compute active Q heads once, active K groups once, then active V groups once. Inactive gains remain captured, visible and validated.',
    attentionPolicy: 'Compute all raw scores before any row softmax, including forbidden cells. Causality and key validity intersect. One sqrt(Dk=2) supplies every score. Each query-head row keeps its own stable probabilities over original shared K/V storage.',
    nativePolicy: 'One actual sqrt, then allowed stableSoftmax exp outputs in h,i,j order. The shifted arguments repeat the same subtraction of identical immutable operands as the unchanged primitive: functional witnesses, not physical interception. Masked cells have no shifted field or native leaf. No native math occurs in serialization.',
    zeroPolicy: 'Every scalar operand, arithmetic result and copy uses binary64 WORD, including -0. Choices, dimensions, indices, decisions and analytical counts use VALUE. Projections and dots add their two products directly. Weighted feature folds start at +0 and retain every masked product and addition.',
    cachePolicy: 'KCache and VCache each retain 4*Hkv active binary64 words. Logical payload=(keyElements+valueElements)*elementBytes for one layer. The 2/4/8-byte assumption changes counts only; it performs no cast or quantization. Q, weights, outputs, evidence copies, array overhead, traffic and timing are excluded.',
    limitsPolicy: 'Hand-set forward-only attention toy: B=1,Tq=Tk=2,Din=Dk=Dv=2. No learned parameters, output projection, residual, FFN, tokenizer, generation, training, quantization, measured memory or speedup. Changing Hkv can change outputs and does not losslessly compress arbitrary MHA.',
  };
  const saved = snapshot({ state, natives, tensors, texts });
  return Object.freeze({ state: saved.state, output: saved.tensors.find(record => record.id === joinedTensor.id)!, natives: saved.natives, tensors: saved.tensors, texts: saved.texts });
}
