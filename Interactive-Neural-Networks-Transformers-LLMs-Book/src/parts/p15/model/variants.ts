import { finite, NumericalFault, stableSoftmax, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { DecoderNative, DecoderTrace } from './decoder';
export { decoderTrace as variantTrace } from './decoder';

export interface VariantState {
  mode: number;
  query00: number; query01: number; query10: number; query11: number;
  memory00: number; memory01: number; memory10: number; memory11: number; memory20: number; memory21: number;
  q: number; k: number; v: number; key0: number; key1: number; key2: number;
}
export interface VariantEvaluation {
  state: VariantState; output: TensorRecord; natives: DecoderNative[];
  tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['mode', 'query00', 'query01', 'query10', 'query11', 'memory00', 'memory01', 'memory10', 'memory11', 'memory20', 'memory21', 'q', 'k', 'v', 'key0', 'key1', 'key2'];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
export function variantState(value: unknown): VariantState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key))) invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const captured: Record<string, number> = {};
  descriptors.forEach((descriptor, i) => {
    const word = descriptor!.value, key = RAW_FIELDS[i];
    if (typeof word !== 'number' || !Number.isFinite(word)) throw new NumericalFault('NONFINITE', `state.${key} must be an actual finite number.`);
    captured[key] = word;
  });
  for (const key of RAW_FIELDS) {
    const word = captured[key];
    if (key === 'mode') {
      if (!Number.isInteger(word) || word < 0 || word > 2) invalid('mode must be an integer in {0,1,2}.');
    } else if (key.startsWith('key')) {
      if (!Number.isInteger(word) || (word !== 0 && word !== 1)) invalid(`${key} must be an integer in {0,1}.`);
    } else {
      const bound = key === 'q' || key === 'k' || key === 'v' ? 1 : 4;
      if (word < -bound || word > bound) invalid(`${key} must be between ${-bound} and ${bound}.`);
    }
  }
  return snapshot(captured as unknown as VariantState);
}
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance); record.dtype = 'int32'; record.precision = 0; return record;
}

export function evaluateVariant(value: unknown, trace: DecoderTrace, prefix: string): VariantEvaluation {
  const state = variantState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const Tq = state.mode === 0 ? 3 : 2, Tk = state.mode === 1 ? 2 : 3;
  const keyValidity = [state.key0, state.key1, state.key2], allowed: boolean[] = [];
  for (let i = 0; i < Tq; i++) for (let j = 0; j < Tk; j++) allowed.push(keyValidity[j] === 1 && (state.mode !== 1 || j <= i));
  for (let i = 0; i < Tq; i++) if (!allowed.slice(i * Tk, (i + 1) * Tk).some(entry => entry))
    throw new NumericalFault('FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');

  const queryOrigin = state.mode === 0 ? 1 : 0, keyValueOrigin = state.mode === 1 ? 0 : 1;
  trace.add(`${prefix}_setup`, 'Capture both sources after complete mask preflight', 'Q=Xq*WQ; K=Xkv*WK; V=Xkv*WV; S=Q*K^T/sqrt(2); P=allowedSoftmax(S); O=P*V',
    'All seventeen finite raw fields and their domains, then the ASCII prefix and every allowed row, are checked before this first frame. One attention sublayer is compared; padding excludes keys only and never removes a query.',
    { ...state }, { ...state, B: 1, H: 1, Tq, Tk, D: 2, Dk: 2, Dv: 2, queryOrigin, keyValueOrigin, rawInputCount: 17 });
  const query = [state.query00, state.query01, state.query10, state.query11];
  const memory = [state.memory00, state.memory01, state.memory10, state.memory11, state.memory20, state.memory21];
  const querySource = queryOrigin === 0 ? query : memory, keyValueSource = keyValueOrigin === 0 ? query : memory;
  const queryRawStart = queryOrigin === 0 ? 1 : 5, keyValueRawStart = keyValueOrigin === 0 ? 1 : 5;
  const WQ = [state.q, 0, state.q, state.q], WK = [state.k, 0, 0, state.k], WV = [state.v, state.v, 0, state.v];
  const Q: number[] = [], K: number[] = [], V: number[] = [];
  const qProducts: number[] = [], kProducts: number[] = [], vProducts: number[] = [];
  function project(name: string, source: number[], rows: number, weights: number[], origin: number, rawStart: number, products: number[], values: number[]) {
    for (let i = 0; i < rows; i++) for (let d = 0; d < 2; d++) {
      const sourceOffset0 = 2 * i, sourceOffset1 = sourceOffset0 + 1, weightOffset0 = d, weightOffset1 = 2 + d;
      const x0 = source[sourceOffset0], x1 = source[sourceOffset1], w0 = weights[weightOffset0], w1 = weights[weightOffset1];
      const product0 = finite(x0 * w0, 'projection product0'), product1 = finite(x1 * w1, 'projection product1');
      const projected = finite(product0 + product1, 'projection direct sum');
      products.push(product0, product1); values.push(projected);
      trace.add(`${prefix}_project_${name}_${i}_${d}`, `${name} row ${i}, feature ${d}: two products then their direct sum`, 'product0=x0*w0; product1=x1*w1; value=product0+product1',
        'Source offsets address the selected origin; raw offsets address the complete raw17 record. Weight offsets address row-feature storage. There is no initial +0, bias, fused operation or zero-gain bypass.',
        { i, d, origin, sourceOffset0, sourceOffset1, rawOffset0: rawStart + sourceOffset0, rawOffset1: rawStart + sourceOffset1, weightOffset0, weightOffset1, outputOffset: 2 * i + d, x0, x1, w0, w1 },
        { product0, product1, value: projected });
    }
  }
  project('Q', querySource, Tq, WQ, queryOrigin, queryRawStart, qProducts, Q);
  project('K', keyValueSource, Tk, WK, keyValueOrigin, keyValueRawStart, kProducts, K);
  project('V', keyValueSource, Tk, WV, keyValueOrigin, keyValueRawStart, vProducts, V);
  const divisor = finite(Math.sqrt(2), 'attention divisor');
  if (divisor <= 0) invalid('attention divisor must be positive.');
  const natives: DecoderNative[] = [{ id: `${prefix}_sqrt`, kind: 'sqrt', input: 2, output: divisor }];
  trace.add(`${prefix}_scale`, 'Compute the single key-width divisor', 'divisor=sqrt(Dk)',
    'One actual sqrt(2) is reused by every score division, including forbidden score cells.', { Dk: 2 }, { divisor });
  const scoreProducts: number[] = [], dots: number[] = [], scores: number[] = [];
  for (let i = 0; i < Tq; i++) for (let j = 0; j < Tk; j++) {
    const queryOffset0 = 2 * i, queryOffset1 = queryOffset0 + 1, keyOffset0 = 2 * j, keyOffset1 = keyOffset0 + 1;
    const q0 = Q[queryOffset0], q1 = Q[queryOffset1], k0 = K[keyOffset0], k1 = K[keyOffset1];
    const product0 = finite(q0 * k0, 'score product0'), product1 = finite(q1 * k1, 'score product1');
    const dot = finite(product0 + product1, 'score direct sum'), score = finite(dot / divisor, 'scaled score');
    scoreProducts.push(product0, product1); dots.push(dot); scores.push(score);
    trace.add(`${prefix}_score_${i}_${j}`, `Query ${i}, key ${j}: compute the finite score even when forbidden`, 'product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor',
      'Both key-width coordinates contribute in order. The Boolean eligibility decision controls softmax, not whether this score is calculated. Division has no added shift or +0 stage.',
      { i, j, queryOffset0, queryOffset1, keyOffset0, keyOffset1, q0, q1, k0, k1, divisor, allowed: allowed[i * Tk + j] ? 1 : 0 },
      { product0, product1, dot, score });
  }
  const maxima: number[] = [], terms: number[] = [], denominators: number[] = [], probabilities: number[] = [];
  for (let i = 0; i < Tq; i++) {
    const row = scores.slice(i * Tk, (i + 1) * Tk), mask = allowed.slice(i * Tk, (i + 1) * Tk);
    const normalized = stableSoftmax(row, mask), inputs: Record<string, number> = { i, Tk }, outputs: Record<string, number> = { max: normalized.max };
    finite(normalized.max, 'softmax maximum');
    if (normalized.denominator <= 0) invalid('softmax denominator must be positive.');
    for (let j = 0; j < Tk; j++) {
      inputs[`score${j}`] = row[j]; inputs[`allowed${j}`] = mask[j] ? 1 : 0;
      const term = finite(normalized.terms[j], 'softmax term');
      if (mask[j]) {
        if (term <= 0) invalid('allowed softmax terms must be positive.');
        // This repeats the primitive's identical subtraction; it does not intercept Math.exp.
        const shifted = finite(row[j] - normalized.max, 'shifted logit');
        outputs[`shifted${j}`] = shifted;
        natives.push({ id: `${prefix}_exp_${i}_${j}`, kind: 'exp', input: shifted, output: term });
      }
      outputs[`term${j}`] = term;
      terms.push(term);
    }
    outputs.denominator = normalized.denominator;
    for (let j = 0; j < Tk; j++) {
      const probability = finite(normalized.probabilities[j], 'attention probability');
      outputs[`probability${j}`] = probability; probabilities.push(probability);
    }
    maxima.push(normalized.max); denominators.push(normalized.denominator);
    trace.add(`${prefix}_row_${i}`, `Query ${i}: allowed-only stable softmax in key order`, 'max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=fold(+0,terms); probability[j]=term[j]/denominator',
      'The unchanged platform primitive prefers +0 on a mixed signed-zero maximum tie, exponentiates only allowed keys, adds all Tk terms from +0 and divides every term. Allowed shifted witnesses repeat its identical immutable subtraction; no extra exp is evaluated and forbidden shifts are absent.',
      inputs, outputs);
  }
  const weightedProducts: number[] = [], weightedPartials: number[] = [], values: number[] = [];
  for (let i = 0; i < Tq; i++) {
    const sums = [0, 0];
    for (let j = 0; j < Tk; j++) for (let d = 0; d < 2; d++) {
      const probabilityOffset = i * Tk + j, valueOffset = 2 * j + d, storageOffset = (i * Tk + j) * 2 + d, outputOffset = 2 * i + d;
      const probability = probabilities[probabilityOffset], value = V[valueOffset], previous = sums[d];
      const product = finite(probability * value, 'weighted value product'), sum = finite(previous + product, 'weighted output sum');
      sums[d] = sum; weightedProducts.push(product); weightedPartials.push(sum);
      trace.add(`${prefix}_weighted_${i}_${j}_${d}`, `Query ${i}, key ${j}, value feature ${d}: product then running sum`, 'product=probability*value; sum=previous+product',
        'Each output feature starts at literal +0 and visits every key in ascending order. A forbidden +0 probability still multiplies its actual value, so a negative value can produce a saved -0 product. No slot is skipped.',
        { i, j, d, probabilityOffset, valueOffset, storageOffset, outputOffset, allowed: allowed[probabilityOffset] ? 1 : 0, probability, value, previous }, { product, sum });
    }
    values.push(...sums);
  }
  const scoreShape = [1, 1, Tq, Tk], scoreAxes = ['B', 'H', 'Tq', 'Tk'];
  const allowedTensor = tensor(`${prefix}_Allowed`, scoreShape, scoreAxes, allowed.map(entry => entry ? 1 : 0), 'Boolean key eligibility: key[j] AND (mode!=decoder OR j<=i). Keys only; query rows are retained.');
  allowedTensor.dtype = 'bool'; allowedTensor.precision = 0; allowedTensor.values = [...allowed];
  const output = tensor(`${prefix}_Output`, [1, 1, Tq, 2], ['B', 'H', 'Tq', 'Dv'], values, 'Final saved +0-initialized, ascending-key weighted sums; no output projection, bias, residual or normalization.');
  const tensors = [
    tensor(`${prefix}_Raw`, [17], ['RawField'], RAW_FIELDS.map(key => (state as unknown as Record<string, number>)[key]), 'Captured raw17 in texts.rawFields order. mode/key0/key1/key2 are VALUE; thirteen source/gain fields are binary64 WORD, including -0.'),
    tensor(`${prefix}_Query`, [1, 2, 2], ['B', 'QueryPosition', 'D'], query, 'Unchanged raw query00,query01,query10,query11 words, including when inactive in encoder mode.'),
    tensor(`${prefix}_Memory`, [1, 3, 2], ['B', 'MemoryPosition', 'D'], memory, 'Unchanged raw memory00,memory01,memory10,memory11,memory20,memory21 words, including when inactive in decoder mode.'),
    integers(`${prefix}_KeyValidity`, [3], ['KeySlot'], keyValidity, 'Captured positional key bits for the selected K/V origin; key2 is validated but inactive in decoder mode. VALUE.'),
    integers(`${prefix}_SourceOrigins`, [2], ['SourceRole'], [queryOrigin, keyValueOrigin], 'Q-source then K/V-source codes: query=0,memory=1. VALUE; equal numbers do not merge origins.'),
    tensor(`${prefix}_QuerySource`, [1, Tq, 2], ['B', 'Tq', 'D'], querySource, 'Q source WORD copies: memory in encoder mode, query in decoder/cross modes.'),
    tensor(`${prefix}_KeyValueSource`, [1, Tk, 2], ['B', 'Tk', 'D'], keyValueSource, 'K/V source WORD copies: query in decoder mode, memory in encoder/cross modes.'),
    integers(`${prefix}_QuerySourceOffsets`, [Tq, 2], ['Tq', 'D'], querySource.map((_, offset) => queryRawStart + offset), 'Raw17 VALUE offsets for each Q-source coordinate, in row-major order.'),
    integers(`${prefix}_KeyValueSourceOffsets`, [Tk, 2], ['Tk', 'D'], keyValueSource.map((_, offset) => keyValueRawStart + offset), 'Raw17 VALUE offsets for each K/V-source coordinate, in row-major order.'),
    tensor(`${prefix}_WQ`, [2, 2], ['D', 'Dk'], WQ, 'Row-feature WQ=[[q,+0],[q,q]]: gain slots copy q WORD; structural zero is literal +0.'),
    tensor(`${prefix}_WK`, [2, 2], ['D', 'Dk'], WK, 'Row-feature WK=[[k,+0],[+0,k]]: gain slots copy k WORD; structural zeros are literal +0.'),
    tensor(`${prefix}_WV`, [2, 2], ['D', 'Dv'], WV, 'Row-feature WV=[[v,v],[+0,v]]: gain slots copy v WORD; structural zero is literal +0.'),
    tensor(`${prefix}_QProducts`, [Tq, 2, 2], ['Tq', 'Dk', 'InputFeature'], qProducts, 'Actual Q projection product0,product1 for each query row/output feature; direct sum without an initial +0.'),
    tensor(`${prefix}_KProducts`, [Tk, 2, 2], ['Tk', 'Dk', 'InputFeature'], kProducts, 'Actual K projection product0,product1 for each key row/output feature; direct sum without an initial +0.'),
    tensor(`${prefix}_VProducts`, [Tk, 2, 2], ['Tk', 'Dv', 'InputFeature'], vProducts, 'Actual V projection product0,product1 for each key row/output feature; direct sum without an initial +0.'),
    tensor(`${prefix}_Q`, [1, 1, Tq, 2], ['B', 'H', 'Tq', 'Dk'], Q, 'Actual Q direct sums from the declared Q origin; singleton batch/head axes require no permutation.'),
    tensor(`${prefix}_K`, [1, 1, Tk, 2], ['B', 'H', 'Tk', 'Dk'], K, 'Actual K direct sums from the declared K/V origin; source row j uses offset 2*j+d.'),
    tensor(`${prefix}_V`, [1, 1, Tk, 2], ['B', 'H', 'Tk', 'Dv'], V, 'Actual V direct sums from the declared K/V origin; every row remains computed under padding.'),
    tensor(`${prefix}_Divisor`, [1], ['Scalar'], [divisor], 'Actual single sqrt(2) output WORD, copied into every score division and the native ledger.'),
    tensor(`${prefix}_ScoreProducts`, [Tq, Tk, 2], ['Tq', 'Tk', 'Dk'], scoreProducts, 'Actual score product0,product1 for every query/key pair, including forbidden pairs.'),
    tensor(`${prefix}_Dots`, scoreShape, scoreAxes, dots, 'Direct product0+product1 WORD at offset i*Tk+j, without an initial +0.'),
    tensor(`${prefix}_Scores`, scoreShape, scoreAxes, scores, 'Actual dot/divisor WORD for every query/key pair, including forbidden pairs; no shift or -Infinity sentinel.'),
    allowedTensor,
    tensor(`${prefix}_Maxima`, [1, 1, Tq], ['B', 'H', 'Tq'], maxima, 'Actual platform Math.max of allowed scores, including +0 preference on mixed-zero ties.'),
    tensor(`${prefix}_Terms`, scoreShape, scoreAxes, terms, 'Actual platform exp outputs at allowed positions; forbidden positions are literal +0 with no exp call.'),
    tensor(`${prefix}_Denominators`, [1, 1, Tq], ['B', 'H', 'Tq'], denominators, 'Actual platform Tk-ordered term sums from literal +0, copied without reassociation.'),
    tensor(`${prefix}_Probabilities`, scoreShape, scoreAxes, probabilities, 'Actual platform term/denominator at every position; forbidden probabilities are +0.'),
    tensor(`${prefix}_WeightedProducts`, [Tq, Tk, 2], ['Tq', 'Tk', 'Dv'], weightedProducts, 'Every actual P[i,j]*V[j,d] WORD at (i*Tk+j)*2+d; masked products can be -0.'),
    tensor(`${prefix}_WeightedPartials`, [Tq, Tk, 2], ['Tq', 'Tk', 'Dv'], weightedPartials, 'Actual updated sum after every product, with independent +0-initialized feature accumulators; traversal i,j,d.'),
    output,
    tensor(`${prefix}_NativeArguments`, [natives.length, 2], ['Native', 'NativeField'], natives.flatMap(leaf => [leaf.input, leaf.output]), 'Ordered actual native input,output WORD copies. Exp inputs functionally reconstruct the identical subtraction; exp outputs are actual platform terms. No extra native call in serialization.'),
    integers(`${prefix}_NativeKinds`, [natives.length], ['Native'], natives.map(leaf => leaf.kind === 'sqrt' ? 0 : 1), 'VALUE native kind codes in occurrence order: sqrt=0,exp=1; bind texts.nativeIds and texts.nativeKinds.'),
  ];
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS],
    modeNames: ['Encoder self-attention', 'Decoder causal self-attention', 'Cross-attention'],
    modeName: ['Encoder self-attention', 'Decoder causal self-attention', 'Cross-attention'][state.mode],
    sourceNames: ['query', 'memory'], sourceRoles: ['Q', 'K/V'],
    querySource: queryOrigin === 0 ? 'query' : 'memory', keyValueSource: keyValueOrigin === 0 ? 'query' : 'memory',
    inactiveFields: state.mode === 0 ? ['query00', 'query01', 'query10', 'query11'] : state.mode === 1 ? ['memory00', 'memory01', 'memory10', 'memory11', 'memory20', 'memory21', 'key2'] : [],
    nativeIds: natives.map(leaf => leaf.id), nativeKinds: natives.map(leaf => leaf.kind), nativeFields: ['input', 'output'],
    projectionProductFields: ['product0', 'product1'], scoreProductFields: ['product0', 'product1'],
    scopePolicy: 'One hand-set attention sublayer with B=H=1 and D=Dk=Dv=2. No complete encoder/decoder block, output projection, residual, normalization, FFN, loss, training, generation or cache is computed.',
    sourcePolicy: 'Encoder Q/K/V use all three memory rows. Decoder Q/K/V use both query rows. Cross Q uses both query rows and K/V use all three memory rows. Numeric equality never changes source identity; all inactive raw fields remain editable, captured and validated.',
    maskPolicy: 'key0/key1/key2 are key-position validity for the selected K/V source. Encoder/cross allow each valid memory key for every query. Decoder intersects query-key validity with j<=i; key2 is inactive. Padding never deletes query rows. An empty row faults before any frame, projection or native call.',
    arithmeticPolicy: 'Compute all Q, then K, then V in row/feature order with two products and one direct sum. Compute one sqrt(2), all scores in i,j order, all softmax rows in i order, then every weighted product and partial sum in i,j,d order. Score division has no added +0. Output accumulators start +0 separately for each feature.',
    softmaxPolicy: 'The unchanged platform stableSoftmax computes allowed-only Math.max with +0 tie preference, actual allowed exp terms, forbidden literal +0 terms, a Tk-ordered denominator starting +0 and every term/denominator probability. Forbidden finite scores remain saved; forbidden shifts and native occurrences are absent.',
    nativePolicy: 'Occurrence order is one sqrt(2), then exp for allowed i,j pairs in row/key order. Each exp input repeats the same subtraction of the immutable score and actual maximum used by stableSoftmax: a functional witness, not physical call interception. Each exp output copies the actual term; serialization performs no extra exp.',
    wordPolicy: 'Thirteen raw source/gain fields, their source and weight copies, every arithmetic result and native argument/output use binary64 WORD including -0. mode, key bits, dimensions, origins, offsets, counts and native kind codes use VALUE; mask tensors use Boolean VALUE. Gain slots copy words directly and structural weight zeros are literal +0. Forbidden terms/probabilities are +0; weighted products retain their computed signs.',
    storagePolicy: 'All storage is row-major. Active source/output offset is 2*row+d, score offset is i*Tk+j, projection product offset is (row*2+d)*2+inputFeature and weighted product/partial offset is (i*Tk+j)*2+d. Raw offsets identify the separate raw17 origins. All tensors have at most four axes.',
    inactivePolicy: state.mode === 0 ? 'The four query controls are inactive numerically but still captured and validated. Padded memory rows remain Q rows.' : state.mode === 1 ? 'The six memory controls and key2 are inactive numerically but still captured and validated. key0 must be valid because query row0 cannot use a future key.' : 'Both source streams and all three key bits are active. A memory key j>i remains eligible when its key bit is valid; no causal rule is applied across streams.',
  };
  const savedTensors = snapshot(tensors);
  return Object.freeze({ state, output: savedTensors[tensors.indexOf(output)], natives: snapshot(natives), tensors: savedTensors, texts: snapshot(texts) });
}
