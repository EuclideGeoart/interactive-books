import { finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { OUTPUT_HEAD_DEFAULTS, projectHeads } from '../../p06/model/heads';
import { featureNorm, sameShapeAdd, type ComponentTrace } from '../../p07/model/components';
import { feedForward } from '../../p07/model/ffn';
import { integerTensor } from '../../p09/model/text';
import { ALL_IDS, forwardTiny, tinyParameters, tinyTrace, type TinyForward } from '../../p10/model/tiny';
import { directDistribution, type DirectDistribution } from '../../p11/model/choice';

export interface KVCache {
  revision: 'tiny-kv-v1'; parameters: Record<string, number>;
  ids: number[]; positions: number[]; keys: number[]; values: number[];
}
export interface CachedAppend {
  before: KVCache; cache: KVCache; position: number; newID: number;
  distribution: DirectDistribution; tensors: TensorRecord[];
}
function prefixInput(prefix: string): void {
  if (typeof prefix !== 'string' || !prefix.length) throw new NumericalFault('INVALID_INPUT', 'prefix must be an actual nonempty string.');
}
function ownCache(value: unknown): Record<string, unknown> {
  const names = ['revision', 'parameters', 'ids', 'positions', 'keys', 'values'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new NumericalFault('INVALID_INPUT', 'cache must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'cache requires exactly revision, parameters, ids, positions, keys, values as own data fields.');
  const descriptors = names.map(name => Object.getOwnPropertyDescriptor(value, name));
  if (descriptors.some(descriptor => !descriptor || !Object.hasOwn(descriptor, 'value')))
    throw new NumericalFault('INVALID_INPUT', 'Every cache field must be own data, not an accessor.');
  return Object.fromEntries(names.map((name, i) => [name, descriptors[i]!.value]));
}
// Return detached descriptor values only after checking the complete container, before numeric reads.
function arrayData(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype)
    throw new NumericalFault('INVALID_INPUT', `${label} must have the ordinary Array prototype.`);
  const length = Object.getOwnPropertyDescriptor(value, 'length')!.value as number;
  if (length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', `${label} exceeds 6 stored entries.`);
  const names = Array.from({ length }, (_, i) => String(i));
  if (Reflect.ownKeys(value).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key))))
    throw new NumericalFault('INVALID_INPUT', `${label} allows only dense indexed data and length.`);
  const descriptors = names.map(name => Object.getOwnPropertyDescriptor(value, name));
  if (descriptors.some(descriptor => !descriptor || !Object.hasOwn(descriptor, 'value')))
    throw new NumericalFault('INVALID_INPUT', `${label} must contain own data entries, not holes or accessors.`);
  return descriptors.map(descriptor => descriptor!.value);
}
function activeIDs(values: unknown[], parameters: Record<string, number>, label: string): number[] {
  const active = ALL_IDS.slice(0, 3 + parameters.merges);
  return values.map((id, i) => {
    if (typeof id !== 'number' || !Number.isFinite(id) || !Number.isInteger(id) || !active.includes(id))
      throw new NumericalFault('INVALID_INPUT', `${label}[${i}] must be an active public model ID.`);
    return id;
  });
}
function tokenLength(length: number, empty: boolean): void {
  if (!empty && !length) throw new NumericalFault('UNAVAILABLE', 'Numeric prefill requires at least one observed token.');
  if (length > 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'Cache prefixes support at most 3 observed tokens.');
}
export function emptyCache(parameters: Record<string, number>): KVCache {
  return snapshot({ revision: 'tiny-kv-v1', parameters: tinyParameters(parameters), ids: [], positions: [], keys: [], values: [] });
}
function scoped(trace: ComponentTrace, prefix: string, context: string): ComponentTrace {
  return { ...trace, add: (id, label, equation, explanation, inputs, outputs) =>
    trace.add(`${prefix}_${id}`, `${prefix}: ${label}`, equation, `${context} ${explanation}`, inputs, outputs) };
}
export function cacheTensors(cache: KVCache, stem: string): TensorRecord[] {
  if (!cache.ids.length) return [];
  return [
    ...integerTensor(`${stem}IDs`, 'CachePosition', cache.ids, 'Ordered observed public IDs; cache coherence is an external-helper input precondition.'),
    ...integerTensor(`${stem}Positions`, 'CachePosition', cache.positions, 'Absolute positions 0..N-1, not local append-query indices.'),
    tensor(`${stem}Keys`, [1, 1, cache.ids.length, 2], ['B', 'H', 'CachePosition', 'Dk'], cache.keys, 'Saved already-rotated K. Appends retain prior coordinates exactly; no second rotation.'),
    tensor(`${stem}Values`, [1, 1, cache.ids.length, 2], ['B', 'H', 'CachePosition', 'Dv'], cache.values, 'Saved unrotated projected V in observed-prefix order.'),
  ];
}
export function scopedForward(parameters: Record<string, number>, ids: number[], trace: ComponentTrace, prefix: string): { forward: TinyForward; tensors: TensorRecord[] } {
  prefixInput(prefix);
  const numeric = tinyParameters(parameters), raw = arrayData(ids, 'inputIDs'); tokenLength(raw.length, false);
  const inputIDs = activeIDs(raw, numeric, 'inputIDs'), saved = tinyTrace(), forward = forwardTiny(numeric, inputIDs, saved);
  const context = `Actual full-prefix call ${prefix}, absolute positions 0..${inputIDs.length - 1}.`;
  for (const step of saved.steps) scoped(trace, prefix, context).add(step.id, step.label, step.equation, step.explanation, step.inputs, step.outputs);
  return { forward, tensors: forward.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `${context} ${record.provenance}` })) };
}
export function prefillCache(parameters: Record<string, number>, inputIDs: number[], trace: ComponentTrace, prefix = 'prefill'): { cache: KVCache; forward: TinyForward; tensors: TensorRecord[] } {
  prefixInput(prefix);
  const numeric = tinyParameters(parameters), saved = scopedForward(numeric, inputIDs, trace, prefix), forward = saved.forward;
  const keys = forward.tensors.find(record => record.id === 'RotatedKHeads')!.values as number[];
  const values = forward.tensors.find(record => record.id === 'ProjectionVHeads')!.values as number[];
  const cache: KVCache = snapshot({ revision: 'tiny-kv-v1', parameters: numeric, ids: forward.inputIDs, positions: forward.inputIDs.map((_, i) => i), keys, values });
  const inputs: Record<string, number> = { N: forward.T }, outputs: Record<string, number> = { cacheEntries: cache.ids.length };
  cache.ids.forEach((id, j) => { inputs[`inputID${j}`] = id; outputs[`id${j}`] = cache.ids[j]; outputs[`position${j}`] = cache.positions[j]; });
  keys.forEach((value, i) => { inputs[`rotatedK${i}`] = value; outputs[`key${i}`] = cache.keys[i]; });
  values.forEach((value, i) => { inputs[`projectedV${i}`] = value; outputs[`value${i}`] = cache.values[i]; });
  trace.add(`${prefix}_capture`, 'Capture actual full-prefill rotated keys and unrotated values', 'cache.K=RotatedKHeads; cache.V=ProjectionVHeads; positions=0..N-1',
    'The constructor establishes coherence from real forward outputs. It retains no old queries, hidden rows, logits or probabilities in the cache. Full prefill evidence remains separately saved.', inputs, outputs);
  return snapshot({ cache, forward, tensors: [...saved.tensors, ...cacheTensors(cache, `${prefix}_Cache`)] });
}

// Coherent K/V is a precondition for external callers. Structural guards do not certify arbitrary finite payloads.
export function appendCached(parameters: Record<string, number>, expectedPrefixIDs: number[], cache: KVCache, newID: number, trace: ComponentTrace, prefix = 'cache'): CachedAppend {
  prefixInput(prefix);
  const numeric = tinyParameters(parameters), raw = ownCache(cache);
  if (raw.revision !== 'tiny-kv-v1') throw new NumericalFault('INVALID_INPUT', 'cache.revision must be tiny-kv-v1.');
  const previousParameters = tinyParameters(raw.parameters as Record<string, number>);
  const arrays = ['ids', 'positions', 'keys', 'values'].map(name => arrayData(raw[name], `cache.${name}`));
  const [idsRaw, positionsRaw, keysRaw, valuesRaw] = arrays, N = idsRaw.length;
  tokenLength(N, true);
  if (positionsRaw.length !== N || keysRaw.length !== 2 * N || valuesRaw.length !== 2 * N)
    throw new NumericalFault('SHAPE_MISMATCH', 'cache positions length must be N; keys and values lengths must be 2N.');
  const ids = activeIDs(idsRaw, previousParameters, 'cache.ids');
  const positions = positionsRaw.map((position, j) => {
    if (typeof position !== 'number' || !Number.isInteger(position) || position !== j)
      throw new NumericalFault('INVALID_INPUT', 'CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.');
    return position;
  });
  const keys = keysRaw.map((value, i) => finite(value as number, `cache.keys[${i}]`));
  const values = valuesRaw.map((value, i) => finite(value as number, `cache.values[${i}]`));
  const expectedRaw = arrayData(expectedPrefixIDs, 'expectedPrefixIDs'); tokenLength(expectedRaw.length, true);
  const expected = activeIDs(expectedRaw, numeric, 'expectedPrefixIDs');
  finite(newID, 'newID');
  if (!Number.isInteger(newID) || !ALL_IDS.slice(0, 3 + numeric.merges).includes(newID))
    throw new NumericalFault('INVALID_INPUT', 'newID must be an active public model ID.');
  if (Object.keys(numeric).some(key => numeric[key] !== previousParameters[key]))
    throw new NumericalFault('UNAVAILABLE', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.');
  if (expected.length !== N || expected.some((id, j) => id !== ids[j]))
    throw new NumericalFault('UNAVAILABLE', 'CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.');
  if (N >= 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'Appending would exceed 3 observed cache entries.');
  const before: KVCache = snapshot({ revision: 'tiny-kv-v1', parameters: previousParameters, ids, positions, keys, values });
  const local = scoped(trace, prefix, `True one-query append: local row0 is absolute position ${N}; no prior query or old K/V projection is recomputed.`);
  const V = 3 + numeric.merges, classIDs = ALL_IDS.slice(0, V), rowIndex = classIDs.indexOf(newID);
  const X = [numeric[`e${rowIndex}0`], numeric[`e${rowIndex}1`]];
  local.add('input_0', `Gather only new observed ID${newID} at absolute position ${N}`, 'inputRow=compactRow(newID); X=E[inputRow,:]',
    'Numeric helpers permit observed EOS; outer wrappers separately implement logical EOS stopping.', { position: N, newID }, { inputRow: rowIndex, x0: X[0], x1: X[1] });
  const ln1 = featureNorm('layer', 'ln1_0', X, [1, 1], [0, 0], 1, local).values;
  const xTensor = tensor('X', [1, 1, 2], ['B', 'T', 'D'], X, 'Only the new embedding row; local T=1, absolute position is saved separately.');
  const ln1Tensor = tensor('LN1', [1, 1, 2], ['B', 'T', 'D'], ln1, 'New-row feature LayerNorm; population variance, epsilon1, gamma1, beta0.');
  const tensors: TensorRecord[] = [
    ...integerTensor('AllClassIDs', 'ModelRow', [...ALL_IDS], 'All possible compact model rows; public IDs are labels.'),
    ...integerTensor('ClassIDs', 'Class', classIDs, 'Active compact prefix; V=3+merges.'),
    tensor('E', [5, 2], ['ModelRow', 'D'], Array.from({ length: 5 }, (_, r) => [numeric[`e${r}0`], numeric[`e${r}1`]]).flat(), 'All ten validated editable embeddings, including inactive rows.'),
    tensor('U', [2, 5], ['D', 'ModelRow'], [0, 1].flatMap(d => ALL_IDS.map((_, c) => numeric[`u${d}${c}`])), 'All ten validated readout weights; active prefix alone produces logits.'),
    tensor('Bias', [5], ['ModelRow'], ALL_IDS.map((_, c) => numeric[`b${c}`]), 'All five validated biases; inactive columns remain outside the distribution.'),
    ...integerTensor('InputIDs', 'LocalPosition', [newID], 'Exactly one new observed token is processed.'),
    ...integerTensor('InputRows', 'LocalPosition', [rowIndex], 'Compact embedding row for the new token.'),
    ...integerTensor('AbsoluteQueryPosition', 'Query', [N], 'Absolute N, distinct from the single local query index0.'),
    ...cacheTensors(before, 'Before'), xTensor, ln1Tensor,
  ];
  const hs = { ...OUTPUT_HEAD_DEFAULTS, B: 1, T: 1, H: 1, Dk: 2, Dv: 2, mode: 1, shift: 0,
    wq000: 1, wq001: 0, wq100: 0, wq101: 1, wk000: 1, wk001: 0, wk100: 0, wk101: 1,
    wv000: 1, wv001: 0, wv100: 0, wv101: 1, wo000: 1, wo001: 0, wo010: 0, wo011: 1, x000: ln1[0], x001: ln1[1] };
  const projected = projectHeads(hs, scoped(local, 'heads', 'Source is the new LN1 row, local T=1.'));
  tensors.push(...projected.tensors.map(record => ({ ...record, id: `Projection${record.id}`, provenance: `New LN1 row only. ${record.provenance}` })));
  let angle = 0, cos = 0, sin = 0;
  function rotate(id: 'Q' | 'K', pair: number[]): number[] {
    const x0 = pair[0], x1 = pair[1], frequency = 10000 ** 0;
    angle = finite(N * frequency, 'RoPE angle'); cos = finite(Math.cos(angle), 'RoPE cosine'); sin = finite(Math.sin(angle), 'RoPE sine');
    const product0 = finite(x0 * cos, 'RoPE x0*cos'), product1 = finite(x1 * sin, 'RoPE x1*sin');
    const product2 = finite(x0 * sin, 'RoPE x0*sin'), product3 = finite(x1 * cos, 'RoPE x1*cos');
    const rotated0 = finite(product0 - product1, 'RoPE first coordinate'), rotated1 = finite(product2 + product3, 'RoPE second coordinate');
    local.add(`rope_${id}_0`, `Rotate new ${id} at absolute position ${N}`, 'frequency=10000^0; angle=N*frequency; rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos',
      'Only the new Q/K rotate. Cached K is already rotated and V never rotates. Each product and coordinate is real arithmetic.',
      { position: N, x0, x1, base: 10000, exponent: 0 }, { frequency, angle, cos, sin, product0, product1, product2, product3, rotated0, rotated1 });
    return [rotated0, rotated1];
  }
  const query = rotate('Q', projected.QHeads), newKey = rotate('K', projected.KHeads), newValue = projected.VHeads;
  tensors.push(tensor('RotatedQHeads', [1, 1, 1, 2], ['B', 'H', 'Query', 'Dk'], query, 'New query rotated at absolute N; Query length1.'),
    tensor('NewRotatedKHeads', [1, 1, 1, 2], ['B', 'H', 'NewPosition', 'Dk'], newKey, 'Only the newly computed key, rotated once at absolute N.'),
    tensor('RoPEAngles', [1], ['Query'], [angle], 'Actual absolute N times frequency1, radians.'),
    tensor('RoPECos', [1], ['Query'], [cos], 'Cosine used by new Q/K rotations.'), tensor('RoPESin', [1], ['Query'], [sin], 'Sine used by new Q/K rotations.'));
  const after: KVCache = snapshot({ revision: 'tiny-kv-v1', parameters: numeric, ids: [...ids, newID], positions: [...positions, N], keys: [...keys, ...newKey], values: [...values, ...newValue] });
  const copyInputs: Record<string, number> = { N, newID, newK0: newKey[0], newK1: newKey[1], newV0: newValue[0], newV1: newValue[1] };
  const copyOutputs: Record<string, number> = { cacheEntries: after.ids.length }; let retainedExact = 1;
  for (const [name, old, current] of [['ID', ids, after.ids], ['Position', positions, after.positions], ['K', keys, after.keys], ['V', values, after.values]] as const) {
    old.forEach((value, i) => { copyInputs[`before${name}${i}`] = value; const equal = value === current[i] ? 1 : 0; copyOutputs[`retained${name}${i}`] = equal; retainedExact = retainedExact && equal ? 1 : 0; });
    current.forEach((value, i) => { copyOutputs[`after${name}${i}`] = value; });
  }
  copyOutputs.retainedExact = retainedExact;
  if (!retainedExact) throw new NumericalFault('UNAVAILABLE', 'Retained cache coordinates changed during append.');
  local.add('append', 'Copy prior K/V unchanged and append one actual new row', 'after=[before,new]; retained_i=(before_i===after_i)',
    'Same-implementation retained-copy equality is a narrow check, separate from cross-library numerical witnesses. Empty-before has metadata only, never a zero-shape tensor.', copyInputs, copyOutputs);
  tensors.push(...cacheTensors(after, 'After'));
  const Tk = N + 1, divisor = finite(Math.sqrt(2), 'sqrt(Dk)'), rawScores: number[] = [], scores: number[] = [];
  for (let j = 0; j < Tk; j++) {
    const q0 = query[0], q1 = query[1], k0 = after.keys[j * 2], k1 = after.keys[j * 2 + 1];
    const product0 = finite(q0 * k0, 'score product0'), product1 = finite(q1 * k1, 'score product1');
    const rawScore = finite(product0 + product1, 'raw score'), score = finite(rawScore / divisor, 'scaled score'); rawScores.push(rawScore); scores.push(score);
    local.add(`score_${j}`, `New absolute query ${N} against cached key ${j}`, 'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
      'The query axis has length1; the key axis has length N+1. Only this new query is evaluated.',
      { position: N, j, Dk: 2, divisor, q0, k0, q1, k1 }, { product0, product1, raw: rawScore, score });
  }
  const allowed = after.positions.map(j => j <= N), logits = scores.map(score => finite(score + 0, 'attention common shift'));
  const max = Math.max(...logits.filter((_, j) => allowed[j])), shifted: number[] = [], terms: number[] = [], probabilities: number[] = [];
  const rowInputs: Record<string, number> = { position: N, shift: 0 }, rowOutputs: Record<string, number> = { max }; let denominator = 0;
  for (let j = 0; j < Tk; j++) {
    rowInputs[`score${j}`] = scores[j]; rowInputs[`keyPosition${j}`] = after.positions[j]; rowInputs[`allowed${j}`] = allowed[j] ? 1 : 0;
    const shift = finite(logits[j] - max, 'attention shifted logit'), term = allowed[j] ? finite(Math.exp(shift), 'attention exp') : 0;
    shifted.push(shift); terms.push(term); denominator = finite(denominator + term, 'attention denominator');
    rowOutputs[`logit${j}`] = logits[j]; rowOutputs[`shifted${j}`] = shift; rowOutputs[`term${j}`] = term; rowOutputs[`running${j}`] = denominator;
  }
  if (!(denominator > 0)) throw new NumericalFault('FULLY_MASKED_ROW', 'The new query has no allowed key.');
  rowOutputs.denominator = denominator;
  for (let j = 0; j < Tk; j++) { const p = finite(terms[j] / denominator, 'attention probability'); probabilities.push(p); rowOutputs[`p${j}`] = p; }
  local.add('row', 'Normalize every available key at the absolute append position', 'logit=score+0; allowed=(keyPosition<=N); max=max(allowed logits); term=exp(logit-max); running starts0; p=term/denominator',
    'All available positions0..N are allowed. Comparing keys to local query0 would be wrong. Every shift, exponential and left-to-right running sum is retained.', rowInputs, rowOutputs);
  const mixed: number[] = [];
  for (let d = 0; d < 2; d++) {
    const inputs: Record<string, number> = { d }, outputs: Record<string, number> = {}; let value = 0;
    for (let j = 0; j < Tk; j++) {
      inputs[`p${j}`] = probabilities[j]; inputs[`v${j}`] = after.values[j * 2 + d];
      const product = finite(probabilities[j] * after.values[j * 2 + d], 'weighted V product'); value = finite(value + product, 'weighted V running sum');
      outputs[`product${j}`] = product; outputs[`running${j}`] = value;
    }
    mixed.push(value); outputs.value = value;
    local.add(`mix_${d}`, `Mix unrotated value feature ${d}`, 'product_j=p_j*v_j; running starts0; running_j=previous+product_j; value=last running', 'Multiply then immediately accumulate in ascending cached-key order.', inputs, outputs);
  }
  const attentionShape = [1, 1, 1, Tk], attentionAxes = ['B', 'H', 'Query', 'Key'];
  const mask = tensor('Attentionallowed', attentionShape, attentionAxes, allowed.map(value => value ? 1 : 0), 'Allowed iff cached absolute key position <= absolute query N.'); mask.dtype = 'bool'; mask.values = allowed;
  tensors.push(tensor('Attentionraw', attentionShape, attentionAxes, rawScores, 'Actual two-product new Q dot every cached K.'),
    tensor('Attentionscores', attentionShape, attentionAxes, scores, 'Raw dot products divided by sqrt(Dk=2).'), mask,
    tensor('Attentionlogits', attentionShape, attentionAxes, logits, 'Actual scaled scores plus the fixed common shift0.'),
    tensor('Attentionprobabilities', attentionShape, attentionAxes, probabilities, 'Stable softmax over the complete cached key axis; Query length1.'),
    tensor('AttentionOHeads', [1, 1, 1, 2], ['B', 'H', 'Query', 'Dv'], mixed, 'New query weighted sum of all unrotated cached V.'));
  const C = [...mixed], WO = [1, 0, 0, 1], attention: number[] = [];
  local.add('concat', 'Copy the one-head output into joined feature order', 'C[d]=OHeads[0,0,0,d]; sourceOffset=d; destinationOffset=d',
    'H=1 still has a real declared copy; both coordinates and offsets are retained.', { sourceOffset0: 0, sourceValue0: mixed[0], sourceOffset1: 1, sourceValue1: mixed[1] }, { destinationOffset0: 0, c0: C[0], destinationOffset1: 1, c1: C[1] });
  for (let d = 0; d < 2; d++) {
    const product0 = finite(C[0] * WO[d], 'WO product0'), running0 = finite(0 + product0, 'WO running0');
    const product1 = finite(C[1] * WO[2 + d], 'WO product1'), running1 = finite(running0 + product1, 'WO running1'); attention.push(running1);
    local.add(`output_${d}`, `Identity output projection feature ${d}`, 'product0=c0*w0; running0=0+product0; product1=c1*w1; running1=running0+product1; value=running1',
      'Identity WO is actually multiplied in the same order as the full-prefix kernel; neither products nor zero additions are bypassed.', { d, c0: C[0], w0: WO[d], c1: C[1], w1: WO[2 + d] }, { product0, running0, product1, running1, value: running1 });
  }
  const attentionTensor = tensor('AttentionOutput', [1, 1, 2], ['B', 'T', 'D'], attention, 'C WO for one local row, with explicit identity WO.');
  tensors.push(tensor('AttentionC', [1, 1, 2], ['B', 'T', 'JoinedValue'], C, 'One-head Query to local token-major joined-feature copy.'), tensor('AttentionWO', [2, 2], ['JoinedValue', 'D'], WO, 'Explicit identity2 output projection.'), attentionTensor);
  function residual(id: string, left: TensorRecord, right: TensorRecord): TensorRecord {
    const result = sameShapeAdd(id, left, right), inputs: Record<string, number> = {}, outputs: Record<string, number> = {};
    for (let d = 0; d < 2; d++) { inputs[`left${d}`] = left.values[d] as number; inputs[`right${d}`] = right.values[d] as number; outputs[`value${d}`] = result.values[d] as number; }
    local.add(id === 'R1' ? 'residual1' : 'residual2', `${id}: both new-row residual coordinates`, 'value_d=left_d+right_d', 'Exact same named [B,T,D] shapes; no broadcast or hidden coordinate omission.', inputs, outputs); return result;
  }
  const r1 = residual('R1', xTensor, attentionTensor), ln2 = featureNorm('layer', 'ln2_0', r1.values as number[], [1, 1], [0, 0], 1, local).values;
  const ln2Tensor = tensor('LN2', [1, 1, 2], ['B', 'T', 'D'], ln2, 'New-row feature LayerNorm of R1; population variance, epsilon1, gamma1, beta0.'); tensors.push(r1, ln2Tensor);
  const fs = { B: 1, T: 1, f100: 1, f101: 0, f102: 0, f110: 0, f111: 1, f112: 0, fb10: 0, fb11: 0, fb12: 0, f200: 1, f201: 0, f210: 0, f211: 1, f220: 0, f221: 0, fb20: 0, fb21: 0 };
  const ffn = feedForward(fs, ln2Tensor, local, 'ffn'); tensors.push(...ffn.tensors);
  const yTensor = residual('Y', r1, ffn.output), y = yTensor.values as number[]; tensors.push(yTensor);
  const readout: number[] = [];
  for (let c = 0; c < V; c++) {
    const y0 = y[0], y1 = y[1], u0 = numeric[`u0${c}`], u1 = numeric[`u1${c}`], bias = numeric[`b${c}`];
    const product0 = finite(y0 * u0, 'readout product0'), product1 = finite(y1 * u1, 'readout product1');
    const sum = finite(product0 + product1, 'readout sum'), logit = finite(sum + bias, 'readout logit'); readout.push(logit);
    local.add(`readout_${c}`, `Read out active compact class ${c}`, 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
      'Only V=3+merges active columns are output classes; all five storage columns were validated.', { c, y0, u0, y1, u1, bias }, { product0, product1, sum, logit });
  }
  tensors.push(tensor('Logits', [1, V], ['Position', 'Class'], readout, 'Actual new Y times active U, then active Bias.'));
  const distribution = directDistribution(readout, classIDs, local, 'class');
  tensors.push(...distribution.tensors.map(record => ({ ...record, id: `Choice${record.id}` })));
  return snapshot({ before, cache: after, position: N, newID, distribution, tensors: tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual cached append ${prefix}: local row0 is absolute ${N}; no old query/K/V recomputation. ${record.provenance}` })) });
}

export function compareValues(name: string, cached: number[], full: number[], shape: number[], axes: string[], trace: ComponentTrace, tensors: TensorRecord[]): number {
  if (cached.length !== full.length) throw new NumericalFault('SHAPE_MISMATCH', `${name}: comparison operands must have identical lengths.`);
  const inputs: Record<string, number> = { count: cached.length, initialMaximum: 0 }, outputs: Record<string, number> = {};
  const delta: number[] = [], absolute: number[] = [], running: number[] = []; let maximum = 0;
  for (let i = 0; i < cached.length; i++) {
    inputs[`cached${i}`] = cached[i]; inputs[`full${i}`] = full[i];
    const difference = finite(cached[i] - full[i], `${name} subtraction`), error = finite(Math.abs(difference), `${name} absolute error`);
    maximum = Math.max(maximum, error); delta.push(difference); absolute.push(error); running.push(maximum);
    outputs[`delta${i}`] = difference; outputs[`absolute${i}`] = error; outputs[`runningMax${i}`] = maximum;
  }
  outputs.maximum = maximum;
  trace.add(`compare_${name}`, `Compare every actual ${name} coordinate`, 'delta_i=cached_i-full_i; absolute_i=abs(delta_i); runningMax_i=max(previous,absolute_i)',
    'These are actual saved operands, subtractions and maxima. No zero fill, rounding or universal cross-library bitwise assertion is used.', inputs, outputs);
  for (const [suffix, values, provenance] of [['Cached', cached, 'Actual cached operands.'], ['Full', full, 'Actual independently recomputed full-prefix operands.'], ['Delta', delta, 'Actual cached-full subtraction.'], ['Abs', absolute, 'Actual abs(Delta).'], ['RunningMax', running, 'Actual running maximum from0 in flat coordinate order.']] as const)
    tensors.push(tensor(`Compare${name}${suffix}`, shape, axes, values, provenance));
  return maximum;
}
