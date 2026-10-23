import { NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decoderTrace, type DecoderTrace } from './decoder';
import { createToyWork } from './timing-work';

export interface SystemsState {
  B: number; L: number; T: number; D: number; M: number; Hq: number; Hkv: number;
  F: number; V: number; weightBits: number; kvBits: number;
}
export interface SystemsEvaluation {
  state: SystemsState; summary: Record<string, number>; tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['B', 'L', 'T', 'D', 'M', 'Hq', 'Hkv', 'F', 'V', 'weightBits', 'kvBits'];
const RANGES = [[1, 4], [1, 4], [1, 16], [0, 8], [2, 16], [1, 4], [1, 4], [1, 32], [2, 32]];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
export function systemsState(value: unknown): SystemsState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key)))
    invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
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
  RAW_FIELDS.forEach((key, i) => {
    if (i < RANGES.length) {
      const [min, max] = RANGES[i];
      if (!Number.isInteger(s[key]) || s[key] < min || s[key] > max) invalid(`${key} must be an integer from ${min} to ${max}.`);
    } else if (s[key] !== 8 && s[key] !== 16 && s[key] !== 32) invalid(`${key} must be exactly 8, 16 or 32.`);
  });
  if (s.M % s.Hq !== 0) invalid('M must be divisible by Hq.');
  if (s.Hkv > s.Hq) invalid('Hkv must be no greater than Hq.');
  if (s.Hq % s.Hkv !== 0) invalid('Hq must be divisible by Hkv.');
  return snapshot(s as unknown as SystemsState);
}
export const systemsTrace = decoderTrace;
function countTensor(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance); record.precision = 0; return record;
}

export function evaluateSystems(value: unknown, trace: DecoderTrace, prefix: string): SystemsEvaluation {
  const state = systemsState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix))
    invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const { B, L, T, D, M, Hq, Hkv, F, V, weightBits, kvBits } = state;
  function emit(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void {
    for (const entry of Object.values(outputs)) if (!Number.isSafeInteger(entry) || entry < 0)
      throw new NumericalFault('UNSUPPORTED_SIZE', 'IV64 count intermediates must be nonnegative safe integers.');
    trace.add(`${prefix}_${id}`, label, equation, explanation, inputs, outputs);
  }
  const d = M / Hq, J = Hkv * d, groupWidth = Hq / Hkv, weightBytesPerScalar = weightBits / 8, kvBytesPerScalar = kvBits / 8;
  emit('dimensions', 'Derive head widths and hypothetical scalar bytes', 'd=M/Hq; J=Hkv*d; groupWidth=Hq/Hkv; weightBytesPerScalar=weightBits/8; kvBytesPerScalar=kvBits/8',
    'All eleven raw fields have already passed structural, finite, integer and sharing checks. Bit choices change logical payload only; the real toy always uses binary64.',
    { M, Hq, Hkv, weightBits, kvBits, bitsPerByte: 8 }, { d, J, groupWidth, weightBytesPerScalar, kvBytesPerScalar });
  const groups: number[] = [];
  for (let h = 0; h < Hq; h++) {
    const group = Math.floor(h / groupWidth); groups.push(group);
    emit(`map_${h}`, `Query head ${h}: shared K and V group`, 'group=floor(h/groupWidth)',
      'Contiguous sharing uses this same group for keys and values. It does not merge query heads or expand the stored KV groups.', { h, groupWidth }, { group });
  }
  const parameterNames = ['Q', 'K', 'V', 'O', 'FF1', 'FF2'], widths = [[M, M], [M, J], [M, J], [M, M], [M, F], [F, M]];
  const parameterLedger: number[] = []; let A = 0;
  for (let n = 0; n < widths.length; n++) {
    const [inputWidth, outputWidth] = widths[n], previous = A, product = inputWidth * outputWidth;
    A = previous + product; parameterLedger.push(inputWidth, outputWidth, product, A);
    emit(`parameter_${n}`, `Per-layer ${parameterNames[n]} weights`, 'product=inputWidth*outputWidth; partial=previous+product',
      'Count every scalar in this bias-free row-feature matrix, then add it in Q,K,V,O,FF1,FF2 order. Distinct layers will each store this complete set.',
      { n, inputWidth, outputWidth, previous }, { product, partial: A });
  }
  const embeddingParameters = V * M, layerParameters = L * A, parameters = embeddingParameters + layerParameters;
  const weightBytes = parameters * weightBytesPerScalar, metadataBytes = 0, representedBytes = weightBytes + metadataBytes;
  emit('weights', 'Store tied embeddings once and distinct layers separately', 'embeddingParameters=V*M; layerParameters=L*A; parameters=embeddingParameters+layerParameters; weightBytes=parameters*weightBytesPerScalar; metadataBytes=0; representedBytes=weightBytes+metadataBytes',
    'The input embedding and all-row output readout share one table. Zero metadata is an explicit fictional raw-format assumption, not a claim about actual quantized checkpoints.',
    { V, M, L, A, weightBytesPerScalar }, { embeddingParameters, layerParameters, parameters, weightBytes, metadataBytes, representedBytes });
  const layerMatrixMAC = L * A, readoutMAC = M * V, baseMACPerToken = layerMatrixMAC + readoutMAC;
  emit('base', 'Matrix terms for one processed token', 'layerMatrixMAC=L*A; readoutMAC=M*V; baseMACPerToken=layerMatrixMAC+readoutMAC',
    'Every processed row gets all layer projections, the ordinary two-matrix FFN and the tied-table readout. Attention contractions are added separately.',
    { L, A, M, V }, { layerMatrixMAC, readoutMAC, baseMACPerToken });
  const cacheLedger: number[] = [], scratchLedger: number[] = [];
  function cache(history: number, tag: string): Record<string, number> {
    const kBL = B * L, kGroups = kBL * Hkv, kRows = kGroups * history, KElements = kRows * d, KBytes = KElements * kvBytesPerScalar;
    const vBL = B * L, vGroups = vBL * Hkv, vRows = vGroups * history, VElements = vRows * d, VBytes = VElements * kvBytesPerScalar;
    const totalElements = KElements + VElements, totalBytes = KBytes + VBytes;
    const saved = { history, kBL, kGroups, kRows, KElements, KBytes, vBL, vGroups, vRows, VElements, VBytes, totalElements, totalBytes };
    emit(`cache_${tag}`, `Logical K plus V payload: ${tag}`, 'kBL=B*L; kGroups=kBL*Hkv; kRows=kGroups*history; KElements=kRows*d; KBytes=KElements*kvBytesPerScalar; vBL=B*L; vGroups=vBL*Hkv; vRows=vGroups*history; VElements=vRows*d; VBytes=VElements*kvBytesPerScalar; totalElements=KElements+VElements; totalBytes=KBytes+VBytes',
      'Count original K and V groups separately, then sum once. This is logical represented storage across layers, without query tensors, expanded KV copies, allocator overhead or measured traffic. The growth row counts one added history position.',
      { B, L, Hkv, history, d, kvBytesPerScalar }, saved);
    cacheLedger.push(history, KElements, VElements, totalElements, KBytes, VBytes, totalBytes);
    return saved;
  }
  const growth = cache(1, 'growth');
  const BL = B * L, BLHq = BL * Hq, prefillHeadQueries = BLHq * T, prefillDenseCells = prefillHeadQueries * T;
  emit('dense', 'Dense computed prefill score cells', 'BL=B*L; BLHq=BL*Hq; prefillHeadQueries=BLHq*T; prefillDenseCells=prefillHeadQueries*T',
    'The declared dense algorithm computes forbidden future scores and dense probability-times-value products too. Hq counts score paths; Hkv is not the score multiplier.',
    { B, L, Hq, T }, { BL, BLHq, prefillHeadQueries, prefillDenseCells });
  let causalSum = 0; const causalRows: number[] = [];
  for (let i = 0; i < T; i++) {
    const keys = i + 1, previous = causalSum; causalSum = previous + keys;
    causalRows.push(keys, previous, causalSum);
    emit(`causal_${i}`, `Prompt query ${i}: count allowed keys`, 'keys=i+1; partial=previous+keys',
      'Causal eligibility includes this position itself. This ordered triangle describes allowed cells, not reduced dense matrix work.',
      { i, previous }, { keys, partial: causalSum });
  }
  const nextT = T + 1, triangleProduct = T * nextT, triangle = triangleProduct / 2;
  const prefillAllowedCells = BLHq * causalSum, closedAllowedCells = BLHq * triangle;
  emit('allowed', 'Separate causal eligibility from dense computed cells', 'nextT=T+1; triangleProduct=T*nextT; triangle=triangleProduct/2; prefillAllowedCells=BLHq*causalSum; closedAllowedCells=BLHq*triangle',
    'The actual increasing-query sum and its closed form are both retained. Dense computed cells remain the arithmetic multiplier.',
    { T, BLHq, causalSum, divisor: 2 }, { nextT, triangleProduct, triangle, prefillAllowedCells, closedAllowedCells });
  if (prefillAllowedCells !== closedAllowedCells) throw new Error('IV64 causal counts must match the closed form.');
  const prefillCache = cache(T, 'prefill');
  function scratch(q: number, history: number, cacheBytes: number, tag: string): Record<string, number> {
    const Bq = B * q, fiveM = 5 * M, plusF = fiveM + F, width = plusF + V, featureElements = Bq * width;
    const BHq = B * Hq, headQueries = BHq * q, scoreElements = headQueries * history, probabilityElements = headQueries * history;
    const scorePair = scoreElements + probabilityElements, totalElements = featureElements + scorePair;
    const scratchBytes = 4 * totalElements, weightAndCache = representedBytes + cacheBytes, accountedBytes = weightAndCache + scratchBytes;
    const saved = { q, history, Bq, fiveM, plusF, width, featureElements, BHq, headQueries, scoreElements, probabilityElements, scorePair, totalElements, scratchBytes, weightAndCache, accountedBytes };
    emit(`scratch_${tag}`, `Declared one-layer scratch: ${tag}`, 'Bq=B*q; fiveM=5*M; plusF=fiveM+F; width=plusF+V; featureElements=Bq*width; BHq=B*Hq; headQueries=BHq*q; scoreElements=headQueries*history; probabilityElements=headQueries*history; scorePair=scoreElements+probabilityElements; totalElements=featureElements+scorePair; scratchBytes=4*totalElements; weightAndCache=representedBytes+cacheBytes; accountedBytes=weightAndCache+scratchBytes',
      'Five M-wide buffers are X/residual, Q, joined messages, attention projection and FFN output; also retain F-wide hidden, V-wide logits and separate one-layer scores/probabilities. Four bytes per scalar is hypothetical activation accounting. This ledger is not physical peak allocation, bandwidth or runtime heap usage.',
      { B, q, history, M, F, V, Hq, featureBuffers: 5, activationBytes: 4, representedBytes, cacheBytes }, saved);
    scratchLedger.push(...Object.values(saved));
    return saved;
  }
  const prefillScratch = scratch(T, T, prefillCache.totalBytes, 'prefill');
  const prefillRows = B * T, prefillBaseMAC = prefillRows * baseMACPerToken;
  const prefillScoreMAC = d * prefillDenseCells, prefillMessageMAC = d * prefillDenseCells;
  const prefillBaseAndScores = prefillBaseMAC + prefillScoreMAC, prefillMAC = prefillBaseAndScores + prefillMessageMAC;
  emit('prefill', 'Matrix MACs for the actual planned prefill', 'prefillRows=B*T; prefillBaseMAC=prefillRows*baseMACPerToken; prefillScoreMAC=d*prefillDenseCells; prefillMessageMAC=d*prefillDenseCells; prefillBaseAndScores=prefillBaseMAC+prefillScoreMAC; prefillMAC=prefillBaseAndScores+prefillMessageMAC',
    'Both dense attention contractions count every computed cell. Matrix MACs exclude softmax, ReLU, residuals, lookup, control, copies, checksum, allocation and data movement.',
    { B, T, baseMACPerToken, d, prefillDenseCells }, { prefillRows, prefillBaseMAC, prefillScoreMAC, prefillMessageMAC, prefillBaseAndScores, prefillMAC });
  let appendScoreCells = 0, appendMAC = 0, finalCache = prefillCache, finalScratch = prefillScratch;
  const appendRows: number[] = [];
  for (let j = 1; j <= D; j++) {
    const history = T + j, scoreCells = BLHq * history, baseMAC = B * baseMACPerToken;
    const scoreMAC = d * scoreCells, messageMAC = d * scoreCells, baseAndScores = baseMAC + scoreMAC, matrixMAC = baseAndScores + messageMAC;
    const previousCells = appendScoreCells, previousMAC = appendMAC;
    appendScoreCells = previousCells + scoreCells; appendMAC = previousMAC + matrixMAC;
    emit(`append_${j}`, `Append pass ${j}: include its own K and V`, 'history=T+j; scoreCells=BLHq*history; baseMAC=B*baseMACPerToken; scoreMAC=d*scoreCells; messageMAC=d*scoreCells; baseAndScores=baseMAC+scoreMAC; matrixMAC=baseAndScores+messageMAC; appendScoreCells=previousCells+scoreCells; appendMAC=previousMAC+matrixMAC',
      'One new query per sequence attends through T+j, including its own position. Increase j in order and retain the real computed row and both running totals.',
      { T, j, BLHq, B, baseMACPerToken, d, previousCells, previousMAC }, { history, scoreCells, baseMAC, scoreMAC, messageMAC, baseAndScores, matrixMAC, appendScoreCells, appendMAC });
    finalCache = cache(history, `append_${j}`); finalScratch = scratch(1, history, finalCache.totalBytes, `append_${j}`);
    appendRows.push(j, history, scoreCells, matrixMAC, finalCache.KBytes, finalCache.VBytes, finalCache.totalBytes, finalScratch.scratchBytes, finalScratch.accountedBytes, appendScoreCells, appendMAC);
  }
  const DT = D * T, nextD = D + 1, appendTriangleProduct = D * nextD, appendTriangle = appendTriangleProduct / 2;
  const historySum = DT + appendTriangle, closedAppendCells = BLHq * historySum, batchAppends = B * D;
  const appendBaseMAC = batchAppends * baseMACPerToken, appendScoreMAC = d * closedAppendCells, appendMessageMAC = d * closedAppendCells;
  const appendBaseAndScores = appendBaseMAC + appendScoreMAC, closedAppendMAC = appendBaseAndScores + appendMessageMAC;
  emit('appendClosed', 'Retain the append closed form alongside actual rows', 'DT=D*T; nextD=D+1; appendTriangleProduct=D*nextD; appendTriangle=appendTriangleProduct/2; historySum=DT+appendTriangle; closedAppendCells=BLHq*historySum; batchAppends=B*D; appendBaseMAC=batchAppends*baseMACPerToken; appendScoreMAC=d*closedAppendCells; appendMessageMAC=d*closedAppendCells; appendBaseAndScores=appendBaseMAC+appendScoreMAC; closedAppendMAC=appendBaseAndScores+appendMessageMAC',
    'The closed form checks the increasing-j row aggregate without substituting a fictional table. D=0 gives real zero aggregate work and no append rows.',
    { D, T, BLHq, B, baseMACPerToken, d, divisor: 2, appendScoreCells, appendMAC },
    { DT, nextD, appendTriangleProduct, appendTriangle, historySum, closedAppendCells, batchAppends, appendBaseMAC, appendScoreMAC, appendMessageMAC, appendBaseAndScores, closedAppendMAC });
  if (appendScoreCells !== closedAppendCells || appendMAC !== closedAppendMAC) throw new Error('IV64 ordered append totals must match the closed form.');
  const totalMAC = prefillMAC + appendMAC, matrixFLOPs = 2 * totalMAC, finalHistory = T + D, selectedOutputsWithoutEOS = D + 1;
  const analytical = { d, J, groupWidth, parameters, weightBytes, metadataBytes,
    prefillKBytes: prefillCache.KBytes, prefillVBytes: prefillCache.VBytes, prefillCacheBytes: prefillCache.totalBytes,
    finalKBytes: finalCache.KBytes, finalVBytes: finalCache.VBytes, finalCacheBytes: finalCache.totalBytes, cacheGrowthBytes: growth.totalBytes,
    prefillDenseCells, prefillAllowedCells, appendScoreCells, baseMACPerToken, prefillMAC, appendMAC, totalMAC, matrixFLOPs,
    prefillScratchBytes: prefillScratch.scratchBytes, prefillAccountedBytes: prefillScratch.accountedBytes,
    finalScratchBytes: finalScratch.scratchBytes, finalAccountedBytes: finalScratch.accountedBytes, finalHistory, selectedOutputsWithoutEOS };
  emit('totals', 'Keep analytical resources separate from neural correctness and time', 'totalMAC=prefillMAC+appendMAC; matrixFLOPs=2*totalMAC; finalHistory=T+D; selectedOutputsWithoutEOS=D+1; other fields copy saved counts',
    'D counts appended forward passes. With a nonempty prompt, no EOS and stopping immediately after the final selection, G=D+1 selected outputs leaves the final selected token outside cache. FLOPs mean matrix operations only. No elapsed time follows.',
    { prefillMAC, appendMAC, T, D, two: 2 }, analytical);
  const tensors: TensorRecord[] = [
    countTensor(`${prefix}_RawState`, [11], ['RawField'], RAW_FIELDS.map(key => state[key as keyof SystemsState]), 'All eleven captured raw VALUE fields in texts.rawFields order; D=-0 is VALUE zero.'),
    countTensor(`${prefix}_HeadToGroup`, [Hq], ['QueryHead'], groups, 'Contiguous shared K/V group per query head; no expanded cache is allocated.'),
    countTensor(`${prefix}_ParameterLedger`, [6, 4], ['Matrix', 'ParameterField'], parameterLedger, 'Q,K,V,O,FF1,FF2 rows; inputWidth,outputWidth,product,partial. Only scalar count evidence, never allocated model weights.'),
    countTensor(`${prefix}_WeightLedger`, [7], ['WeightField'], [embeddingParameters, layerParameters, parameters, weightBytesPerScalar, weightBytes, metadataBytes, representedBytes], 'embeddingParameters,layerParameters,parameters,weightBytesPerScalar,weightBytes,metadataBytes,representedBytes; zero metadata is an assumption.'),
    countTensor(`${prefix}_CacheLedger`, [D + 2, 7], ['CacheStage', 'CacheField'], cacheLedger, 'Rows: one-position growth, prefill, then performed append passes in increasing j. Fields: history,KElements,VElements,totalElements,KBytes,VBytes,totalBytes. No hypothetical cache tensor is allocated.'),
    countTensor(`${prefix}_CausalRows`, [T, 3], ['PromptQuery', 'CausalField'], causalRows, 'keys,previous,partial for actual increasing-query causal eligibility; dense computed work stays separate.'),
    countTensor(`${prefix}_PrefillCounts`, [5], ['PrefillField'], [prefillDenseCells, prefillAllowedCells, prefillMAC, prefillScratch.scratchBytes, prefillScratch.accountedBytes], 'denseCells,allowedCells,matrixMAC,scratchBytes,accountedBytes for prefill; counts are not observations.'),
  ];
  if (D > 0) tensors.push(countTensor(`${prefix}_AppendRows`, [D, 11], ['AppendPass', 'AppendField'], appendRows,
    'j,history,scoreCells,matrixMAC,KBytes,VBytes,cacheBytes,scratchBytes,accountedBytes,cumulativeScoreCells,cumulativeMAC for performed passes only. Absent when D=0.'));
  tensors.push(
    countTensor(`${prefix}_AppendTotals`, [7], ['AppendTotalField'], [appendScoreCells, closedAppendCells, historySum, appendBaseMAC, appendScoreMAC, appendMessageMAC, appendMAC], 'actualScoreCells,closedScoreCells,historySum,baseMAC,scoreMAC,messageMAC,actualMAC; a computed zero aggregate is retained at D=0.'),
    countTensor(`${prefix}_ScratchLedger`, [D + 1, 16], ['ScratchStage', 'ScratchField'], scratchLedger, 'Prefill then performed append rows. q,history,Bq,fiveM,plusF,width,featureElements,BHq,headQueries,scoreElements,probabilityElements,scorePair,totalElements,scratchBytes,weightAndCache,accountedBytes. Declared one-layer buffers only, not physical peak memory.'),
    countTensor(`${prefix}_AnalyticalSummary`, [27], ['AnalyticalField'], Object.values(analytical), 'Saved analytical VALUE counts in texts.analyticalFields order; no toy float, clock, duration or rate.'),
  );
  function preview(rows: number): number {
    const work = createToyWork(rows), returnedChecksum = work.run(), p = work.inspect(), tag = `${prefix}_toy${rows}`;
    if (!Object.is(returnedChecksum, p.checksum)) throw new Error('IV64 toy return must equal its saved checksum word.');
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        for (let k = 0; k < 2; k++) {
          const offset = ((r * 2 + c) * 2 + k) * 5;
          trace.add(`${tag}_a1_${r}_${c}_${k}`, `Toy ${rows}: first affine row ${r}, hidden ${c}, term ${k}`, 'product=left*right; sum=previous+product',
            'Copy the actual saved binary64 operands, product and partial from the one completed factory run. The first partial starts at literal +0; no zero product is skipped and no arithmetic is replayed here.',
            { r, c, k, left: p.affine1[offset], right: p.affine1[offset + 1], previous: p.affine1[offset + 3] }, { product: p.affine1[offset + 2], sum: p.affine1[offset + 4] });
        }
        trace.add(`${tag}_relu_${r}_${c}`, `Toy ${rows}: ReLU row ${r}, hidden ${c}`, 'value=linear>0 ? linear : +0',
          'Copy the saved hidden value after the actual ReLU decision. Literal +0 is the inactive branch; no bias is added.',
          { r, c, linear: p.hiddenLinear[2 * r + c], zero: 0 }, { value: p.hidden[2 * r + c] });
      }
      for (let c = 0; c < 2; c++) for (let k = 0; k < 2; k++) {
        const offset = ((r * 2 + c) * 2 + k) * 5;
        trace.add(`${tag}_a2_${r}_${c}_${k}`, `Toy ${rows}: second affine row ${r}, output ${c}, term ${k}`, 'product=left*right; sum=previous+product',
          'Copy saved hidden/weight operands, product and partial. Both terms were multiplied and added in increasing hidden-feature order from literal +0, with separate binary64 operations.',
          { r, c, k, left: p.affine2[offset], right: p.affine2[offset + 1], previous: p.affine2[offset + 3] }, { product: p.affine2[offset + 2], sum: p.affine2[offset + 4] });
      }
      for (let c = 0; c < 2; c++) {
        const offset = (2 * r + c) * 3;
        trace.add(`${tag}_checksum_${r}_${c}`, `Toy ${rows}: consume output row ${r}, coordinate ${c}`, 'sum=previous+value',
          'Copy the actual saved row-major checksum fold after both output coordinates of this row were computed. This is correctness evidence, with no elapsed-time claim.',
          { r, c, previous: p.checksumFolds[offset], value: p.checksumFolds[offset + 1] }, { sum: p.checksumFolds[offset + 2] });
      }
    }
    const products = rows * p.productsPerRow, additions = rows * p.additionsPerRow, reluDecisions = rows * p.reluPerRow, checksumAdditions = rows * 2;
    trace.add(`${tag}_complete`, `Toy ${rows}: one complete untimed batch`, 'checksum=copied saved fold; products=rows*8; additions=rows*8; reluDecisions=rows*2; checksumAdditions=rows*2',
      'The pure helper creates this independent workspace and runs it exactly once. No warmup, repetition, clock, asynchronous work or hypothetical planner dtype conversion occurs. Buffer stores and loop/index/control work are additional factory work.',
      { rows, returnedChecksum, productsPerRow: p.productsPerRow, additionsPerRow: p.additionsPerRow, reluPerRow: p.reluPerRow }, { checksum: p.checksum, products, additions, reluDecisions, checksumAdditions });
    tensors.push(
      tensor(`${tag}_X`, [rows, 2], ['Row', 'Input'], p.X, 'Actual fixed binary64 row-feature input; independent sample rows, not autoregressive tokens.'),
      tensor(`${tag}_W1`, [2, 2], ['Input', 'Hidden'], p.W1, 'Actual fixed untrained row-feature first weights [[1,-1],[1,1]]; zero biases are omitted, not added.'),
      tensor(`${tag}_W2`, [2, 2], ['Hidden', 'Output'], p.W2, 'Actual fixed untrained row-feature second weights [[1,2],[-1,1]]; shared by all rows.'),
      tensor(`${tag}_Affine1`, [rows, 2, 2, 5], ['Row', 'Hidden', 'Input', 'AffineField'], p.affine1, 'Saved left,right,product,previous,sum per first-affine term, in row,hidden,input order. Every entry is a binary64 WORD, including +0 and computed -0.'),
      tensor(`${tag}_HiddenLinear`, [rows, 2], ['Row', 'Hidden'], p.hiddenLinear, 'Saved final first-affine partials before ReLU; no floating recomputation while inspecting or tracing.'),
      tensor(`${tag}_Hidden`, [rows, 2], ['Row', 'Hidden'], p.hidden, 'Saved actual ReLU outputs, with literal +0 for linear<=0.'),
      tensor(`${tag}_Affine2`, [rows, 2, 2, 5], ['Row', 'Output', 'Hidden', 'AffineField'], p.affine2, 'Saved left,right,product,previous,sum per second-affine term, in row,output,hidden order. All zero products execute.'),
      tensor(`${tag}_Y`, [rows, 2], ['Row', 'Output'], p.Y, 'Saved actual second-affine outputs consumed by the checksum; no constant-result replacement.'),
      tensor(`${tag}_ChecksumFolds`, [rows, 2, 3], ['Row', 'Output', 'FoldField'], p.checksumFolds, 'Saved previous,value,sum per actual row-major checksum addition, initialized literal +0.'),
      tensor(`${tag}_Checksum`, [1], ['Scalar'], [p.checksum], 'Copy of the completed factory checksum WORD; deterministic correctness only, never a duration or measurement.'),
      countTensor(`${tag}_WorkCounts`, [4], ['WorkCount'], [products, additions, reluDecisions, checksumAdditions], 'products,affineAdditions,reluDecisions,checksumAdditions for one complete batch; loop/index/control/buffer stores are additional.'),
    );
    return p.checksum;
  }
  const oneRowChecksum = preview(1), threeRowChecksum = preview(3);
  const summary = { ...analytical, oneRowChecksum, threeRowChecksum };
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS], analyticalFields: Object.keys(analytical), parameterNames,
    parameterFields: ['inputWidth', 'outputWidth', 'product', 'partial'],
    weightFields: ['embeddingParameters', 'layerParameters', 'parameters', 'weightBytesPerScalar', 'weightBytes', 'metadataBytes', 'representedBytes'],
    cacheStages: ['growth', 'prefill', ...Array.from({ length: D }, (_, i) => `append_${i + 1}`)],
    cacheFields: ['history', 'KElements', 'VElements', 'totalElements', 'KBytes', 'VBytes', 'totalBytes'],
    causalFields: ['keys', 'previous', 'partial'], prefillFields: ['denseCells', 'allowedCells', 'matrixMAC', 'scratchBytes', 'accountedBytes'],
    appendFields: ['j', 'history', 'scoreCells', 'matrixMAC', 'KBytes', 'VBytes', 'cacheBytes', 'scratchBytes', 'accountedBytes', 'cumulativeScoreCells', 'cumulativeMAC'],
    appendTotalFields: ['actualScoreCells', 'closedScoreCells', 'historySum', 'baseMAC', 'scoreMAC', 'messageMAC', 'actualMAC'],
    scratchFields: ['q', 'history', 'Bq', 'fiveM', 'plusF', 'width', 'featureElements', 'BHq', 'headQueries', 'scoreElements', 'probabilityElements', 'scorePair', 'totalElements', 'scratchBytes', 'weightAndCache', 'accountedBytes'],
    affineFields: ['left', 'right', 'product', 'previous', 'sum'], foldFields: ['previous', 'value', 'sum'], workCountFields: ['products', 'affineAdditions', 'reluDecisions', 'checksumAdditions'],
    toyAlgorithm: 'iv64-mlp-ordered-fold-v1', toyEvidence: 'probe-correctness', timingStatus: 'NOT_MEASURED',
    appendAbsence: D === 0 ? 'D=0: no appended forward pass occurred; AppendRows and last-append detail are absent. Final cache and scratch copy prefill; append aggregates are computed zero.' : 'No absence: every requested append pass has its saved row, cache and scratch counts.',
    architecturePolicy: 'Hypothetical bias-free decoder-shaped accounting: L distinct layers, tied embedding/readout [V,M] stored once, Q/O [M,M], K/V [M,J], ordinary FFN [M,F] then [F,M]. No norm, position, bias or gating parameters; no padding, EOS, early stop, scheduler or queue. All processed rows get readout. No hypothetical neural array is allocated.',
    axesPolicy: 'Analytical shapes only: X [B,q,M], Q [B,Hq,q,d], each per-layer original K/V [B,Hkv,S,d], scores/probabilities [B,Hq,q,S], joined [B,q,M], logits [B,q,V]. Prefill q=S=T; append q=1,S=T+j. Layers contribute counts, never an allocated rank-five cache.',
    countPolicy: 'Exact nonnegative integer factors and ordered sums below 2^53. Dense computed prefill cells and causal-allowed cells are separate. Both K and V are counted once, using Hkv; score paths use Hq. MAC means a scalar matrix product term; matrix FLOPs=2*MAC, not all executed operations or fused instruction counts.',
    scratchPolicy: 'Declared one-layer simultaneous buffer ledger only: five M-wide arrays, one F-wide hidden, one V-wide logits, separate scores and probabilities at hypothetical four bytes/scalar. Retain all-layer cache and shared weights separately. Exclude masks, IDs, selection buffers, headers, alignment, allocator reservation, library temporaries, traces, JIT/code/OS/device copies and traffic; no physical peak or bandwidth claim.',
    representationPolicy: 'weightBits/kvBits choose uniform represented bytes only; metadata=0 is an explicit fictional raw-format assumption. No packing, scales, zero points, rounding, quantization, cast or quality experiment. Fixed toy inputs, weights and buffers remain binary64 at every planner choice.',
    generationPolicy: 'D counts appended forward passes, not selected tokens. With nonempty prompt, G>=1, no EOS and stop after the final selection, D=G-1 and cache length T+D excludes the final selected token. Forwarding it is a different policy. No actual generation is performed.',
    toyPolicy: 'Independent one-row then three-row factories each run exactly once. Eight products and eight additions per row in affine paths, two ReLU decisions, plus two checksum additions and buffer/index/control work. Per coordinate start literal +0, compute both terms in increasing feature order; inactive ReLU is literal +0. Inspection and trace copy saved floats only. These hand-set untrained independent samples are not a transformer, attention, cache, token or server benchmark.',
    rolePolicy: 'Raw state, counts, dimensions, indices, metadata and WorkCounts use VALUE (D=-0 equals zero). Every other toy tensor value and every toy floating frame operand/result/checksum/copy uses WORD, including literal +0, computed -0 and integral-looking floats. No native elementary functions or native witness fields exist.',
    timingPolicy: 'NOT_MEASURED has no numeric duration or rate. This pure model never samples a clock, warms up or repeats work. A separate parent-owned explicit-action controller must reuse createToyWork; synthetic clocks cannot establish real measurement. Counts and checksum correctness do not prove speedup, memory-boundness, hardware execution or quality.',
    validationPolicy: 'SOURCE ONLY: all executable checks, canonical/oracle parity, typecheck, build, browser, accessibility, offline and timing checks remain UNRUN under the human FluxGeo hold. Owner adoption is separate from runtime acceptance.',
  };
  return snapshot({ state, summary, tensors, texts });
}
