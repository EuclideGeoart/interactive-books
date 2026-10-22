import { finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { projectHeads, attendHeads, joinHeads, OUTPUT_HEAD_DEFAULTS } from '../../p06/model/heads';
import { featureNorm, sameShapeAdd } from '../../p07/model/components';
import { feedForward, FFN_PARAMETERS } from '../../p07/model/ffn';

export interface DecoderState {
  token0: number; token1: number; positionScale: number;
  q1: number; k1: number; v1: number; o1: number; f1: number;
  q2: number; k2: number; v2: number; o2: number; f2: number;
  biasA: number; biasB: number; biasEOS: number;
}
export interface DecoderGains { q: number; k: number; v: number; o: number; f: number }
export interface DecoderNative { id: string; kind: 'sqrt' | 'exp'; input: number; output: number }
// Observers are trusted structurally; this factory captures each operand once.
export interface DecoderTrace {
  outputs: Record<string, number>; steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>): void;
}
export interface DecoderBlockEvaluation {
  features: number[]; gains: DecoderGains; output: TensorRecord;
  natives: DecoderNative[]; tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
export interface DecoderEvaluation {
  state: DecoderState; features: number[]; block1: DecoderBlockEvaluation; block2: DecoderBlockEvaluation;
  logits: number[]; probabilities: number[]; argmaxIndices: number[]; argmaxIds: number[];
  selectedProbabilities: number[]; nextTokenId: number; nextTokenProbability: number;
  natives: DecoderNative[]; tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['token0', 'token1', 'positionScale', 'q1', 'k1', 'v1', 'o1', 'f1', 'q2', 'k2', 'v2', 'o2', 'f2', 'biasA', 'biasB', 'biasEOS'];
const GAIN_FIELDS = ['q', 'k', 'v', 'o', 'f'];
const IDS = [97, 98, 512];
const STAT_FIELDS = ['sum', 'mean', 'centered0', 'centered1', 'square0', 'square1', 'squareSum', 'variance', 'variancePlusEpsilon', 'denominator'];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
function ownNumbers(value: unknown, names: string[], label: string): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid(`${label} must be a plain object.`);
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid(`${label} must have exactly ${names.join(', ')} as own fields.`);
  const descriptors = names.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${names[i]} must be an own data field, not an accessor.`);
  });
  return Object.fromEntries(descriptors.map((descriptor, i) => [names[i], numeric(descriptor!.value, `${label}.${names[i]}`)]));
}
function scope(prefix: string): void {
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
}
export function decoderState(value: unknown): DecoderState {
  const s = ownNumbers(value, RAW_FIELDS, 'state');
  for (const key of RAW_FIELDS) {
    const x = s[key];
    if (key === 'token0' || key === 'token1') {
      if (!Number.isInteger(x) || !IDS.includes(x)) invalid(`${key} must be an integer token ID in {97,98,512}.`);
    } else {
      const min = key === 'positionScale' ? 0 : key.startsWith('bias') ? -2 : -1;
      const max = key === 'positionScale' ? 1 : key.startsWith('bias') ? 2 : 1;
      if (x < min || x > max) invalid(`${key} must be between ${min} and ${max}.`);
    }
  }
  return snapshot(s as unknown as DecoderState);
}
function featureWords(value: unknown): number[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) invalid('features must be an ordinary dense array.');
  const keys = Reflect.ownKeys(value), descriptors = keys.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach(descriptor => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid('features must contain only own data cells and length.');
  });
  const lengthIndex = keys.indexOf('length'), length = lengthIndex < 0 ? undefined : descriptors[lengthIndex]!.value;
  if (length !== 2 && length !== 4 && length !== 6) invalid('features must contain 2, 4 or 6 words for B=1,T=1..3,D=2.');
  const indices = Array.from({ length }, (_, i) => String(i));
  if (keys.length !== length + 1 || keys.some(key => key !== 'length' && (typeof key !== 'string' || !indices.includes(key)))) invalid('features must have every dense index and no extra own fields or symbols.');
  const words: number[] = [];
  for (let i = 0; i < length; i++) {
    const index = keys.indexOf(String(i));
    if (index < 0) invalid(`features[${i}] must be an own data cell.`);
    words.push(numeric(descriptors[index]!.value, `features[${i}]`));
  }
  words.forEach((word, i) => { if (word < -16 || word > 16) invalid(`features[${i}] must be between -16 and 16.`); });
  return words;
}
export function decoderTrace(): DecoderTrace {
  const outputs: Record<string, number> = {}, steps: StepRecord[] = [], ids = new Set<string>();
  return Object.freeze({ outputs, steps, add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    if (typeof id !== 'string' || !id || ids.has(id)) invalid('Trace IDs must be nonempty and unique.');
    const capturedInputs = Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, numeric(value, `${id}.inputs.${key}`)]));
    const capturedOutputs = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, numeric(value, `${id}.outputs.${key}`)]));
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    const frame = snapshot({ id, label, equation, explanation, inputs: capturedInputs, outputs: capturedOutputs });
    steps.push(frame); ids.add(id);
    for (const [key, value] of Object.entries(capturedOutputs)) outputs[`${id}_${key}`] = value;
  } });
}
function adapter(trace: DecoderTrace, prefix: string, observe?: (id: string, inputs: Record<string, number>, outputs: Record<string, number>) => void): DecoderTrace {
  return { outputs: trace.outputs, steps: trace.steps, add(id, label, equation, explanation, inputs, outputs) {
    observe?.(id, inputs, outputs);
    trace.add(`${prefix}_${id}`, label, equation, explanation, inputs, outputs);
  } };
}
function renamed(records: TensorRecord[], prefix: string): TensorRecord[] {
  return records.map(record => ({ ...record, id: `${prefix}_${record.id}` }));
}
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance); record.dtype = 'int32'; record.precision = 0; return record;
}
function nativeTensors(prefix: string, natives: DecoderNative[]): TensorRecord[] {
  return [
    tensor(`${prefix}_NativeArguments`, [natives.length, 2], ['Native', 'NativeField'], natives.flatMap(leaf => [leaf.input, leaf.output]), 'Ordered actual native input,output words; IDs and kinds are recorded in texts.nativeIds and texts.nativeKinds. No native evaluation occurs while serializing.'),
    integers(`${prefix}_NativeKinds`, [natives.length], ['Native'], natives.map(leaf => leaf.kind === 'sqrt' ? 0 : 1), 'Native kind codes in native occurrence order: sqrt=0, exp=1.'),
  ];
}
function nativeTexts(natives: DecoderNative[]): Record<string, string | string[]> {
  return { nativeIds: natives.map(leaf => leaf.id), nativeKinds: natives.map(leaf => leaf.kind), nativeFields: ['input', 'output'] };
}
function normalize(input: TensorRecord, T: number, trace: DecoderTrace, prefix: string, natives: DecoderNative[]) {
  const gamma = [1, 1], beta = [0, 0], values: number[] = [], normalized: number[] = [], centered: number[] = [], statistics: number[] = [];
  for (let t = 0; t < T; t++) {
    const row = featureNorm('layer', `0_${t}`, (input.values as number[]).slice(2 * t, 2 * t + 2), gamma, beta, 0.25, adapter(trace, prefix));
    natives.push({ id: `${prefix}_0_${t}_sqrt`, kind: 'sqrt', input: row.statistics.variancePlusEpsilon, output: row.statistics.denominator });
    values.push(...row.values); normalized.push(...row.normalized); centered.push(row.statistics.centered0, row.statistics.centered1);
    statistics.push(...STAT_FIELDS.map(key => row.statistics[key]));
  }
  const shape = [1, T, 2], axes = ['B', 'T', 'D'];
  const output = tensor(`${prefix}_Output`, shape, axes, values, 'Actual per-position feature LayerNorm affine output; gamma=[1,1], beta=[0,0], epsilon=1/4.');
  return { output, tensors: [
    tensor(`${prefix}_Gamma`, [2], ['D'], gamma, 'Shared literal feature scales [1,1].'),
    tensor(`${prefix}_Beta`, [2], ['D'], beta, 'Shared literal feature offsets [+0,+0].'),
    tensor(`${prefix}_Statistics`, [1, T, 10], ['B', 'T', 'NormStatistic'], statistics, 'Actual sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator in token order.'),
    tensor(`${prefix}_Centered`, shape, axes, centered, 'Actual saved input feature minus feature mean, before division.'),
    tensor(`${prefix}_Normalized`, shape, axes, normalized, 'Actual centered/denominator words before gamma multiplication and beta addition.'), output,
  ] };
}
function residual(id: string, prefix: string, skip: TensorRecord, branch: TensorRecord, trace: DecoderTrace): TensorRecord {
  const output = sameShapeAdd(id, skip, branch), T = output.shape[1];
  for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
    const offset = 2 * t + d;
    trace.add(`${prefix}_0_${t}_${d}`, `${id}[0,${t},${d}]: skip plus branch`, 'value=skip+branch',
      'The unchanged same-shape primitive performs this actual feature addition. Both residuals are always on; no broadcasting or zero-gain bypass occurs.',
      { b: 0, t, d, skip: skip.values[offset] as number, branch: branch.values[offset] as number }, { value: output.values[offset] as number });
  }
  return output;
}
export function decoderBlock(featuresValue: unknown, gainsValue: unknown, trace: DecoderTrace, prefix: string): DecoderBlockEvaluation {
  const features = featureWords(featuresValue), captured = ownNumbers(gainsValue, GAIN_FIELDS, 'gains');
  for (const key of GAIN_FIELDS) if (captured[key] < -1 || captured[key] > 1) invalid(`gains.${key} must be between -1 and 1.`);
  scope(prefix);
  const gains = captured as unknown as DecoderGains, T = features.length / 2, natives: DecoderNative[] = [];
  const input = tensor(`${prefix}_Features`, [1, T, 2], ['B', 'T', 'D'], features, 'Actual captured per-position block features; repeated token IDs do not merge positions.');
  const gainTensor = tensor(`${prefix}_Gains`, [5], ['Gain'], GAIN_FIELDS.map(key => captured[key]), 'Actual q,k,v,o,f gain words; diagonal slots copy these words and off-diagonal slots are literal +0.');
  const n1 = normalize(input, T, trace, `${prefix}_n1`, natives);
  const s: Record<string, number> = Object.fromEntries(Object.keys(OUTPUT_HEAD_DEFAULTS).map(key => [key, 0]));
  Object.assign(s, { B: 1, T, H: 1, Dk: 2, Dv: 2, mode: 1, valid0: 1, valid1: 1, valid2: 1, shift: 0,
    wq000: gains.q, wq101: gains.q, wk000: gains.k, wk101: gains.k, wv000: gains.v, wv101: gains.v, wo000: gains.o, wo011: gains.o });
  for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) s[`x0${t}${d}`] = n1.output.values[2 * t + d] as number;
  const attentionTrace = adapter(trace, `${prefix}_attn`, (id, inputs, outputs) => {
    if (id === 'score_0_0_0_0') natives.push({ id: `${prefix}_attn_sqrt`, kind: 'sqrt', input: inputs.Dk, output: inputs.divisor });
    if (id.startsWith('row_')) for (let j = 0; j < T; j++) if (inputs[`allowed${j}`] === 1)
      natives.push({ id: `${prefix}_attn_exp_0_0_${inputs.i}_${j}`, kind: 'exp', input: outputs[`shifted${j}`], output: outputs[`term${j}`] });
  });
  const projected = projectHeads(s, attentionTrace), attended = attendHeads(s, projected, attentionTrace), joined = joinHeads(s, attended, attentionTrace);
  const attentionTensors = renamed([...projected.tensors, ...attended.tensors, ...joined.tensors], `${prefix}_attn`);
  const attentionOutput = attentionTensors[attentionTensors.length - 1];
  const r1 = residual(`${prefix}_R1`, `${prefix}_r1`, input, attentionOutput, trace);
  const n2 = normalize(r1, T, trace, `${prefix}_n2`, natives);
  const fs: Record<string, number> = { B: 1, T, ...Object.fromEntries(Object.keys(FFN_PARAMETERS).map(key => [key, 0])), f100: 1, f111: 1, f200: gains.f, f211: gains.f };
  const ff = feedForward(fs, n2.output, trace, `${prefix}_ffn`), ffnTensors = renamed(ff.tensors, `${prefix}_ffn`);
  const output = residual(`${prefix}_Output`, `${prefix}_r2`, r1, ffnTensors[ffnTensors.length - 1], trace);
  const tensors = [input, gainTensor, ...n1.tensors, ...attentionTensors, r1, ...n2.tensors, ...ffnTensors, output, ...nativeTensors(prefix, natives)];
  const texts: Record<string, string | string[]> = {
    ...nativeTexts(natives), gainFields: [...GAIN_FIELDS], normStatisticFields: [...STAT_FIELDS],
    featurePolicy: 'One batch, one to three positions, two features per position. Block output keeps B,T,D axes and feeds the next block directly; it is never a token lookup.',
    kernelPolicy: 'Unchanged p07 featureNorm, p06 projectHeads/attendHeads/joinHeads, p07 feedForward and sameShapeAdd perform all scalar arithmetic. All inactive attention state slots are explicit +0 except validity=1; active dimensions are B1,H1,Dk2,Dv2,mode1,shift+0. Every matrix coordinate and all three FFN hidden coordinates are computed at every gain.',
    nativePolicy: 'Occurrence order is LN1 sqrt by token, one sqrt(Dk), allowed attention exp by query/key, then LN2 sqrt by token. LN arguments/outputs and attention divisor/terms copy actual primitive records. Old stableSoftmax trace shifted values repeat the same subtraction of immutable logit and max operands as its exp arguments: functional reconstruction, not a physical instruction trace. Masked cells have no exp occurrence. No native math occurs in serialization.',
    zeroPolicy: 'Feature words, gain words, arithmetic results and every copy retain binary64 WORD, including allowed -0. Diagonal weights copy gains; every off-diagonal or inactive weight is literal +0. Dimensions, indices, mask decisions and native kind codes use VALUE.',
    limitsPolicy: 'Forward-only authored toy. No differentiated loss, training, optimizer, dropout, sampling, KV cache, physical timing or production-model claim. Public input features are bounded [-16,16], gains [-1,1]; epsilon=1/4, gamma=[1,1], beta=[0,0], width-three ReLU FFN.',
  };
  return snapshot({ features, gains, output, natives, tensors, texts });
}

export function evaluateDecoder(value: unknown, trace: DecoderTrace, prefix: string): DecoderEvaluation {
  const state = decoderState(value); scope(prefix);
  const ids = [state.token0, state.token1], E = [1, 0, 0, 1, 0, 0], positions = [0, 0, 0, state.positionScale];
  const embeddings: number[] = [], features: number[] = [];
  for (let t = 0; t < 2; t++) {
    const tokenId = ids[t], row = IDS.indexOf(tokenId);
    for (let d = 0; d < 2; d++) {
      const embedding = E[2 * row + d], position = positions[2 * t + d], feature = finite(embedding + position, 'embedding plus position');
      embeddings.push(embedding); features.push(feature);
      trace.add(`${prefix}_embedding_${t}_${d}`, `Observed position ${t}, feature ${d}: lookup then add position`, 'feature=embedding+position',
        'Look up this observed token ID in the authored E table and add the displayed absolute-position coordinate. An observed EOS has its explicit zero row; no token is generated or silently stopped.',
        { t, d, tokenId, row, embedding, position }, { feature });
    }
  }
  const block1 = decoderBlock(features, { q: state.q1, k: state.k1, v: state.v1, o: state.o1, f: state.f1 }, trace, `${prefix}_block1`);
  const block2 = decoderBlock(block1.output.values, { q: state.q2, k: state.k2, v: state.v2, o: state.o2, f: state.f2 }, trace, `${prefix}_block2`);
  const U = [1, 0, 0, 0, 1, 0], bias = [state.biasA, state.biasB, state.biasEOS], logits: number[] = [], readout: number[] = [];
  for (let t = 0; t < 2; t++) for (let c = 0; c < 3; c++) {
    const x0 = block2.output.values[2 * t] as number, x1 = block2.output.values[2 * t + 1] as number, u0 = U[c], u1 = U[3 + c];
    const product0 = finite(x0 * u0, 'readout product0'), product1 = finite(x1 * u1, 'readout product1');
    const sum = finite(product0 + product1, 'readout sum'), logit = finite(sum + bias[c], 'readout logit');
    logits.push(logit); readout.push(product0, product1, sum, logit);
    trace.add(`${prefix}_readout_${t}_${c}`, `Readout at position ${t}, class ${c}`, 'product0=x0*u0; product1=x1*u1; sum=product0+product1; logit=sum+bias',
      'Both final block features contribute through actual products for every class, including zero weights. Add that class bias last. U is hand-set, not trained.',
      { t, c, x0, x1, u0, u1, bias: bias[c] }, { product0, product1, sum, logit });
  }
  const natives = [...block1.natives, ...block2.natives], maxima: number[] = [], shifted: number[] = [], terms: number[] = [], denominators: number[] = [], probabilities: number[] = [];
  const argmaxIndices: number[] = [], argmaxIds: number[] = [], selectedProbabilities: number[] = [];
  for (let t = 0; t < 2; t++) {
    const row = logits.slice(3 * t, 3 * t + 3); let max = row[0];
    for (let c = 1; c < 3; c++) if (row[c] > max) max = row[c];
    maxima.push(max);
    trace.add(`${prefix}_classMax_${t}`, `Stable class maximum at position ${t}`, 'max=logit0; scan class1,class2; replace only on strict greater',
      'The maximum is selected from the actual saved logits. Class order is a,b,EOS with ascending IDs 97,98,512.',
      { logit0: row[0], logit1: row[1], logit2: row[2] }, { max });
    const rowTerms: number[] = [];
    for (let c = 0; c < 3; c++) {
      const argument = finite(row[c] - max, 'class shifted logit'), term = finite(Math.exp(argument), 'class exp');
      shifted.push(argument); terms.push(term); rowTerms.push(term);
      natives.push({ id: `${prefix}_readout_exp_${t}_${c}`, kind: 'exp', input: argument, output: term });
      trace.add(`${prefix}_classExp_${t}_${c}`, `Stable class exponential at position ${t}, class ${c}`, 'shifted=logit-max; term=exp(shifted)',
        'Save the exact argument and output at this native exp call. The argument is nonpositive; there is no logarithm or hidden loss.',
        { logit: row[c], max }, { shifted: argument, term });
    }
    let denominator = 0;
    for (let c = 0; c < 3; c++) {
      const previous = denominator; denominator = finite(previous + rowTerms[c], 'class denominator');
      trace.add(`${prefix}_classSum_${t}_${c}`, `Ordered class denominator at position ${t}, class ${c}`, 'sum=previous+term',
        'Start from literal +0 and immediately add terms in class order 0,1,2. Keep this actual running sum; do not simplify equal terms.',
        { previous, term: rowTerms[c] }, { sum: denominator });
    }
    denominators.push(denominator);
    for (let c = 0; c < 3; c++) {
      const probability = finite(rowTerms[c] / denominator, 'class probability'); probabilities.push(probability);
      trace.add(`${prefix}_classProbability_${t}_${c}`, `Class probability at position ${t}, class ${c}`, 'probability=term/denominator',
        'Divide the saved class term by the final saved ordered denominator. Display rounding is never an operand.',
        { term: rowTerms[c], denominator }, { probability });
    }
    let index = 0;
    for (let c = 1; c < 3; c++) if (row[c] > row[index]) index = c;
    const tokenId = IDS[index], probability = probabilities[3 * t + index];
    argmaxIndices.push(index); argmaxIds.push(tokenId); selectedProbabilities.push(probability);
    trace.add(`${prefix}_argmax_${t}`, `Greedy recommendation from position ${t}`, 'index=first maximum logit; tokenId=IDS[index]; probability=probabilities[index]',
      'Strict-greater scanning retains the smallest actual token ID on an exact logit tie. This row recommends the next token after this observed prefix; it does not append it.',
      { logit0: row[0], logit1: row[1], logit2: row[2], probability0: probabilities[3 * t], probability1: probabilities[3 * t + 1], probability2: probabilities[3 * t + 2] }, { index, tokenId, probability });
  }
  const nextTokenId = argmaxIds[1], nextTokenProbability = selectedProbabilities[1];
  const tensors = [
    tensor(`${prefix}_Raw`, [16], ['RawField'], RAW_FIELDS.map(key => (state as unknown as Record<string, number>)[key]), 'Captured raw16 in declared field order; token0/token1 cells are integer VALUE, all other cells binary64 WORD.'),
    integers(`${prefix}_TokenIds`, [1, 2], ['B', 'T'], ids, 'Both observed input token IDs; EOS is an ordinary explicit lookup row here.'),
    integers(`${prefix}_VocabularyIds`, [3], ['Vocab'], IDS, 'Class order and strict-tie ID order: a=97,b=98,EOS=512.'),
    tensor(`${prefix}_E`, [3, 2], ['Vocab', 'D'], E, 'Authored embedding rows [1,0],[0,1],[0,0] for a,b,EOS.'),
    tensor(`${prefix}_Positions`, [1, 2, 2], ['B', 'T', 'D'], positions, 'Literal P0=[+0,+0], P1=[+0,positionScale]; disclosed absolute position addition.'),
    tensor(`${prefix}_Embeddings`, [1, 2, 2], ['B', 'T', 'D'], embeddings, 'Actual E lookup copies before position addition.'),
    tensor(`${prefix}_Features`, [1, 2, 2], ['B', 'T', 'D'], features, 'Actual lookup plus position sums; first block input, retained on its residual skip.'),
    ...block1.tensors, ...block2.tensors,
    tensor(`${prefix}_U`, [2, 3], ['D', 'Vocab'], U, 'Authored feature-last readout rows [1,0,0],[0,1,0].'),
    tensor(`${prefix}_Bias`, [3], ['Vocab'], bias, 'Actual biasA,biasB,biasEOS words, added after both feature products.'),
    tensor(`${prefix}_Readout`, [1, 2, 3, 4], ['B', 'T', 'Vocab', 'ReadoutField'], readout, 'Actual product0,product1,sum,logit per position and class.'),
    tensor(`${prefix}_Logits`, [1, 2, 3], ['B', 'T', 'Vocab'], logits, 'Actual final readout logits before stable class softmax.'),
    tensor(`${prefix}_ClassMaxima`, [1, 2], ['B', 'T'], maxima, 'Actual selected maximum logit per observed position.'),
    tensor(`${prefix}_ClassShifted`, [1, 2, 3], ['B', 'T', 'Vocab'], shifted, 'Actual direct exp arguments, each saved once as logit minus row maximum.'),
    tensor(`${prefix}_ClassTerms`, [1, 2, 3], ['B', 'T', 'Vocab'], terms, 'Actual native exp outputs; no log native exists in this family.'),
    tensor(`${prefix}_ClassDenominators`, [1, 2], ['B', 'T'], denominators, 'Final ordered +0 then term0,term1,term2 running sums.'),
    tensor(`${prefix}_Probabilities`, [1, 2, 3], ['B', 'T', 'Vocab'], probabilities, 'Actual term/final denominator probabilities at every observed position.'),
    integers(`${prefix}_ArgmaxIndices`, [1, 2], ['B', 'T'], argmaxIndices, 'Smallest class index on exact actual-logit ties.'),
    integers(`${prefix}_ArgmaxIds`, [1, 2], ['B', 'T'], argmaxIds, 'Actual selected token IDs in observed-position order.'),
    tensor(`${prefix}_SelectedProbabilities`, [1, 2], ['B', 'T'], selectedProbabilities, 'Unchanged copies of the actual selected class probabilities.'),
    ...nativeTensors(prefix, natives),
  ];
  const texts: Record<string, string | string[]> = {
    ...nativeTexts(natives), rawFields: [...RAW_FIELDS], vocabularyLabels: ['a', 'b', 'EOS'], gainFields: [...GAIN_FIELDS], normStatisticFields: [...STAT_FIELDS], readoutFields: ['product0', 'product1', 'sum', 'logit'],
    inputPolicy: 'Exact own-data raw16 on a plain/null-prototype object: all descriptors, then all actual finite numbers, then domains in raw order, then ASCII prefix. Tokens are integer members {97,98,512}; positionScale [0,1]; ten gains [-1,1]; three biases [-2,2]. No coercion, clamping, partial defaults or skipped inactive computation.',
    architecturePolicy: 'B1,T2,D2,H1,Dk2,Dv2. Look up both observed IDs, add absolute positions, compute two distinct pre-norm causal blocks on actual per-position features, then compute all three readout logits and class probabilities at both positions. Block2 consumes block1 output words, never token IDs or re-embedded values.',
    headPolicy: 'U rows [1,0,0],[0,1,0]; each logit uses two products, sum, bias last. Stable class softmax saves exp arguments/outputs, ordered +0 term sum and divisions. Greedy strict-greater scan over ascending IDs keeps the smallest token ID on exact logit ties. Only the last observed row supplies nextTokenId and nextTokenProbability; no token is appended.',
    nativePolicy: 'Both complete block-native ledgers precede output-head exp occurrences in token/class order. LN sqrt and attention sqrt(Dk) save actual outputs. Old attention shifted arguments repeat the identical immutable-operand subtraction used internally by stableSoftmax: functional word reconstruction, not a physical instruction trace. Output-head exp arguments are captured directly. No log, sin, cos or native call during serialization.',
    numericPolicy: 'Separate finite binary64 scalar operations retain primitive order without contraction or reassociation. Every numeric operand/result/copy uses WORD including admitted -0, except explicit token IDs, indices, dimensions, mask decisions, kind codes and counts use VALUE. Display precision8 is presentation only. Root Raw token cells are VALUE and its other fourteen cells are WORD.',
    nativeAdmissionPolicy: 'Declared future independent policy: positive finite sqrt outputs with argument [1/4,4096] and exp outputs with argument [-256,0], at most four ordered binary64 word steps from an independently isolated RN-even reference. Admit each complete TS/canonical record separately, then require exact scalar/copy words inside it. This is neither bit-exact libm parity nor validation evidence.',
    limitsPolicy: 'Authored forward-only toy with hand-set embeddings, gains, norms, FFN and readout. Two blocks are neither two generated tokens nor two optimizer steps. An observed EOS is an input embedding; generated-EOS stopping is not implemented. No loss, gradient, training, sampling, cache, latency, production intelligence or physical-trace claim. Runtime validation remains deferred under the FluxGeo hold.',
    provenance: 'Owner-chosen IV59 toy within the human full-book source authorization; these concrete model choices are not attributed to the human or the dossier. No external model or dataset.',
  };
  return snapshot({ state, features, block1, block2, logits, probabilities, argmaxIndices, argmaxIds, selectedProbabilities, nextTokenId, nextTokenProbability, natives, tensors, texts });
}
