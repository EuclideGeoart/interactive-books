import { finite, NumericalFault, stableSoftmax, tensor, type FaultCode, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { evaluateIV39 } from '../../p09/model/iv39';
import { decodeBPEIDs, type BPERule } from '../../p09/model/bpe';
import { EOS, type DefinedTextResult } from '../../p09/model/text';
import { decoderBlock, decoderTrace, type DecoderNative, type DecoderTrace } from './decoder';

const NUMERIC_FIELDS = ['merges', 'outputs', 'positionScale', 'q1', 'k1', 'v1', 'o1', 'f1', 'q2', 'k2', 'v2', 'o2', 'f2', 'biasA', 'biasB', 'biasAB', 'biasABAB', 'biasEOS'] as const;
const RAW_FIELDS = ['text', ...NUMERIC_FIELDS];
const IDS = [97, 98, 256, 257, 512];
const E = [1, 0, 0, 1, 1, 1, -1, 1, 0, 0];
const U = [1, 0, 1, -1, 0, 0, 1, 1, 1, 0];
export type CapstoneState = { text: string } & Record<typeof NUMERIC_FIELDS[number], number>;
export interface CapstoneEvaluation {
  state: CapstoneState; summary: Record<string, number>; natives: DecoderNative[];
  tensors: TensorRecord[]; texts: Record<string, string | string[]>;
}
// Only locally constructed modeled faults are public unavailable outcomes.
export class CapstoneFault extends NumericalFault {
  constructor(code: FaultCode, reason: string) { super(code, reason); }
}
function invalid(reason: string): never { throw new CapstoneFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new CapstoneFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
export const capstoneTrace = decoderTrace;
export function capstoneState(value: unknown): CapstoneState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key))) invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const text = descriptors[0]!.value;
  if (typeof text !== 'string') invalid('text must be an actual string, without coercion.');
  const numbers = Object.fromEntries(NUMERIC_FIELDS.map((key, i) => [key, numeric(descriptors[i + 1]!.value, `state.${key}`)]));
  for (const key of NUMERIC_FIELDS) {
    const word = numbers[key];
    if (key === 'merges' || key === 'outputs') {
      const min = key === 'merges' ? 0 : 1;
      if (!Number.isInteger(word) || word < min || word > 2) invalid(`${key} must be an integer from ${min} to 2.`);
      numbers[key] = word === 0 ? 0 : word;
    } else {
      const min = key === 'positionScale' ? 0 : key.startsWith('bias') ? -2 : -1;
      const max = key === 'positionScale' ? 1 : key.startsWith('bias') ? 2 : 1;
      if (word < min || word > max) invalid(`${key} must be between ${min} and ${max}.`);
    }
  }
  if (text.length > 2) throw new CapstoneFault('UNSUPPORTED_SIZE', 'text must contain at most 2 UTF-16 units before strict UTF-8 encoding.');
  return snapshot({ text, ...numbers } as CapstoneState);
}
function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance); record.dtype = 'int32'; record.precision = 0; return record;
}
function prepare(value: unknown, prefix: string) {
  const state = capstoneState(value);
  let tokenizer: DefinedTextResult;
  try { tokenizer = evaluateIV39({ corpus: 'abab', text: state.text, merges: state.merges, eos: 0 }); }
  catch (error) {
    if (error instanceof NumericalFault && Object.getPrototypeOf(error) === NumericalFault.prototype) {
      const code = Object.getOwnPropertyDescriptor(error, 'code'), message = Object.getOwnPropertyDescriptor(error, 'message');
      const reasons = [0, 1].flatMap(offset => [`Unpaired high surrogate at UTF-16 offset ${offset}.`, `Unpaired low surrogate at UTF-16 offset ${offset}.`]);
      if (code && Object.hasOwn(code, 'value') && code.value === 'INVALID_INPUT' && message && Object.hasOwn(message, 'value') && typeof message.value === 'string' && reasons.includes(message.value))
        throw new CapstoneFault('INVALID_INPUT', message.value);
    }
    throw error;
  }
  const values = (id: string): number[] => {
    const found = tokenizer.tensors.find(record => record.id === id);
    if (!found) throw new Error(`IV39 did not retain required tensor ${id}.`);
    return [...found.values] as number[];
  };
  const bytes = tokenizer.outputs.byteCount === 0 ? [] : values('SourceBytes');
  if (bytes.length > 2) throw new CapstoneFault('UNSUPPORTED_SIZE', 'The actual prompt UTF-8 encoding exceeds 2 bytes.');
  if (bytes.some(byte => byte !== 97 && byte !== 98)) throw new CapstoneFault('UNAVAILABLE', 'This hand-set capstone supports only actual a/b UTF-8 bytes.');
  if (!bytes.length) throw new CapstoneFault('UNAVAILABLE', 'A nonempty prompt is required for the first observed row.');
  const ids = values('TargetIDs'), allowed = [true, true, state.merges >= 1, state.merges === 2, true];
  if (!ids.length || ids.length > 2) throw new CapstoneFault('UNSUPPORTED_SIZE', 'The actual prompt must have 1 or 2 BPE token IDs.');
  if (ids.some(id => id === EOS || !IDS.some((candidate, c) => candidate === id && allowed[c]))) throw new CapstoneFault('UNAVAILABLE', 'Every observed BPE ID must be active and have a disclosed embedding row.');
  const rules: BPERule[] = [];
  if (state.merges) {
    const ruleIDs = values('RuleIDs'), left = values('RuleLeft'), right = values('RuleRight');
    ruleIDs.forEach((id, rank) => rules.push({ id, left: left[rank], right: right[rank], bytes: values(`Rule${id}Bytes`) }));
  }
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  return { state, tokenizer, bytes, ids, rules, allowed };
}
function copyTokenizer(record: DefinedTextResult, trace: DecoderTrace, prefix: string): TensorRecord[] {
  for (const frame of record.steps) trace.add(`${prefix}_${frame.id}`, frame.label, frame.equation, frame.explanation, frame.inputs, frame.outputs);
  trace.add(`${prefix}_outputs`, 'Copy the whole actual tokenizer output record', 'copy every actual IV39 primary summary and frame-output alias',
    'This is a copy of the one saved tokenizer result, including all byte/BPE/roundtrip evidence. No encoder, training pass or decoder is replayed for this projection.', {}, { ...record.outputs });
  return record.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}` }));
}
export function evaluateCapstone(value: unknown, trace: DecoderTrace, prefix: string): CapstoneEvaluation {
  const { state, tokenizer, ids, rules, allowed } = prepare(value, prefix);
  const work = capstoneTrace(), natives: DecoderNative[] = [], tensors: TensorRecord[] = [];
  const texts: Record<string, string | string[]> = {};
  const raw = Object.fromEntries(NUMERIC_FIELDS.map(key => [key, state[key]]));
  const activeIndices = IDS.flatMap((_, c) => allowed[c] ? [c] : []), A = activeIndices.length;
  const bias = [state.biasA, state.biasB, state.biasAB, state.biasABAB, state.biasEOS];
  work.add(`${prefix}_setup`, 'Capture the bounded text-to-output computation', 'one actual BPE preparation; each decision=lookup+position+block1+block2+all-position head; final real ID decode',
    'The hand-set, untrained model uses full uncached recomputation. Two blocks are not two generated tokens. No hidden service, learned answer table or compatible KV cache is present.',
    { utf16Units: state.text.length, merges: state.merges, outputs: state.outputs },
    { rawInputCount: 19, numericInputCount: 18, promptTokens: ids.length, activeClasses: A, requestedOutputs: state.outputs });
  work.add(`${prefix}_raw`, 'Retain all eighteen captured numeric controls', 'rawNumeric=raw19 without text',
    'The two counts are VALUE; every other numeric field is a binary64 WORD, including admitted signed zero. Original text is retained separately without normalization.', { ...raw }, { ...raw });
  const vocabInputs: Record<string, number> = {};
  IDS.forEach((id, c) => { vocabInputs[`id${c}`] = id; vocabInputs[`allowed${c}`] = allowed[c] ? 1 : 0; });
  E.forEach((word, i) => { vocabInputs[`e${i}`] = word; });
  U.forEach((word, i) => { vocabInputs[`u${i}`] = word; });
  bias.forEach((word, c) => { vocabInputs[`bias${c}`] = word; });
  work.add(`${prefix}_vocabulary`, 'Declare ascending public classes and hand-set tables', 'IDs=[97,98,256,257,512]; E[Vocab,D]; U[D,Vocab]; active97,98,512 plus learned merge IDs',
    'Public token IDs are distinct from compact class rows. Every class logit is computed, but inactive merge classes are neither exponentiated nor eligible for greedy selection.', vocabInputs,
    { vocabularySize: 5, featureWidth: 2, hiddenWidth: 3, blockCount: 2, activeCount: A });
  const mask = tensor(`${prefix}_ActiveMask`, [5], ['Vocab'], allowed.map(flag => flag ? 1 : 0), 'True means active; merge IDs require their actual learned rank.');
  mask.dtype = 'bool'; mask.values = [...allowed];
  tensors.push(
    tensor(`${prefix}_Raw`, [18], ['RawNumericField'], NUMERIC_FIELDS.map(key => state[key]), 'Raw order excluding text; merges/outputs cells VALUE, remaining sixteen cells WORD including -0.'),
    integers(`${prefix}_VocabularyIds`, [5], ['Vocab'], IDS, 'Ascending public IDs and exact greedy tie order: 97,98,256,257,512.'), mask,
    integers(`${prefix}_ActiveIndices`, [A], ['ActiveClass'], activeIndices, 'Compact class indices of active public IDs, in full class order; maps sparse shifted-argument columns.'),
    tensor(`${prefix}_E`, [5, 2], ['Vocab', 'D'], E, 'Hand-set embedding rows [1,0],[0,1],[1,1],[-1,1],[+0,+0].'),
    tensor(`${prefix}_U`, [2, 5], ['D', 'Vocab'], U, 'Hand-set feature-last readout rows [1,0,1,-1,0] and [0,1,1,1,0].'),
    tensor(`${prefix}_Bias`, [5], ['Vocab'], bias, 'Captured biasA,biasB,biasAB,biasABAB,biasEOS words; inactive columns retain their real biases.'),
    ...copyTokenizer(tokenizer, work, `${prefix}_tokenizer`),
  );
  for (const [key, entry] of Object.entries(tokenizer.texts)) texts[`${prefix}_tokenizer_${key}`] = entry;
  let logicalIDs = [...ids], eos = 0, budget = 0, lastIndex = 0, lastLogit = 0, lastProbability = 0, observedTokens = 0;
  const selectedIDs: number[] = [], dispositions: string[] = [];
  for (let decision = 0; decision < state.outputs; decision++) {
    const f = `${prefix}_forward${decision}`, observed = [...logicalIDs], T = observed.length;
    observedTokens = T;
    const positions: number[] = [], embeddings: number[] = [], features: number[] = [];
    for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const tokenId = observed[t], row = IDS.indexOf(tokenId), embedding = E[2 * row + d];
      const position = d === 0 ? 0 : finite(t * state.positionScale, 'absolute position product');
      const feature = finite(embedding + position, 'embedding plus position');
      positions.push(position); embeddings.push(embedding); features.push(feature);
      work.add(`${f}_feature_${t}_${d}`, `Position ${t}, feature ${d}: actual lookup and position`, 'position=d=0?+0:t*positionScale; feature=embedding+position',
        'Look up the actual observed public ID, multiply its absolute position by the captured scale for feature one, then add each position coordinate once before block1. A generated terminal tail has no feature row.',
        { t, d, tokenId, row, embedding, positionScale: state.positionScale }, { position, feature });
    }
    const block1 = decoderBlock(features, { q: state.q1, k: state.k1, v: state.v1, o: state.o1, f: state.f1 }, work, `${f}_block1`);
    const block2 = decoderBlock(block1.output.values, { q: state.q2, k: state.k2, v: state.v2, o: state.o2, f: state.f2 }, work, `${f}_block2`);
    natives.push(...block1.natives, ...block2.natives);
    tensors.push(
      integers(`${f}_ObservedIds`, [T], ['T'], observed, 'Actual complete prefix forwarded at this decision; no EOS or final pending tail is forwarded.'),
      tensor(`${f}_Positions`, [1, T, 2], ['B', 'T', 'D'], positions, 'Actual absolute P_t=[+0,t*positionScale] words before the first block only.'),
      tensor(`${f}_Embeddings`, [1, T, 2], ['B', 'T', 'D'], embeddings, 'Actual indexed embedding word copies in observed-position order.'),
      tensor(`${f}_Features`, [1, T, 2], ['B', 'T', 'D'], features, 'Actual coordinate-wise E+P words, passed unchanged to block1.'),
      ...block1.tensors, ...block2.tensors,
    );
    for (const [block, evaluated] of [['block1', block1], ['block2', block2]] as const)
      for (const [key, entry] of Object.entries(evaluated.texts)) texts[`${f}_${block}_${key}`] = entry;
    const readout: number[] = [], logits: number[] = [];
    for (let t = 0; t < T; t++) for (let c = 0; c < 5; c++) {
      const x0 = block2.output.values[2 * t] as number, x1 = block2.output.values[2 * t + 1] as number, u0 = U[c], u1 = U[5 + c];
      const product0 = finite(x0 * u0, 'readout product0'), product1 = finite(x1 * u1, 'readout product1');
      const sum = finite(product0 + product1, 'readout sum'), logit = finite(sum + bias[c], 'readout logit');
      readout.push(product0, product1, sum, logit); logits.push(logit);
      work.add(`${f}_readout_${t}_${c}`, `Readout at position ${t}, class ${c}`, 'product0=x0*u0; product1=x1*u1; sum=product0+product1; logit=sum+bias',
        'Compute every class at every observed position, including zero products and inactive merge columns. Bias is added last; there is no reassociation or fused contraction.',
        { t, c, tokenId: IDS[c], x0, x1, u0, u1, bias: bias[c] }, { product0, product1, sum, logit });
    }
    const maxima: number[] = [], shifted: number[] = [], terms: number[] = [], partials: number[] = [], denominators: number[] = [], probabilities: number[] = [];
    for (let t = 0; t < T; t++) {
      const rowLogits = logits.slice(5 * t, 5 * t + 5), row = stableSoftmax(rowLogits, allowed);
      const inputs: Record<string, number> = { t };
      rowLogits.forEach((word, c) => { inputs[`logit${c}`] = word; });
      allowed.forEach((flag, c) => { inputs[`allowed${c}`] = flag ? 1 : 0; });
      const outputs: Record<string, number> = { max: row.max };
      for (const c of activeIndices) {
        const argument = finite(rowLogits[c] - row.max, 'allowed class shifted logit'), term = finite(row.terms[c], 'actual class exp');
        shifted.push(argument); outputs[`shifted${c}`] = argument;
        natives.push({ id: `${f}_head_exp_${t}_${c}`, kind: 'exp', input: argument, output: term });
      }
      for (let c = 0; c < 5; c++) outputs[`term${c}`] = finite(row.terms[c], 'class term');
      let partial = 0;
      for (let c = 0; c < 5; c++) {
        partial = finite(partial + row.terms[c], 'class ordered denominator copy');
        partials.push(partial); outputs[`partial${c}`] = partial;
      }
      outputs.denominator = row.denominator;
      for (let c = 0; c < 5; c++) outputs[`p${c}`] = finite(row.probabilities[c], 'class probability');
      maxima.push(row.max); terms.push(...row.terms); denominators.push(row.denominator); probabilities.push(...row.probabilities);
      work.add(`${f}_softmax_${t}`, `Active-class softmax at observed position ${t}`, 'max=Math.max(allowed logits); term=allowed?exp(logit-max):+0; denominator=ordered +0 fold over all five terms; p=term/denominator',
        'The unchanged stableSoftmax supplies the actual terms, denominator and five divisions. Shifted arguments and denominator partials repeat the same immutable-operand operations for functional evidence, as in IV59 attention. Inactive classes have no shifted field or native occurrence; their terms and probabilities are policy +0.', inputs, outputs);
    }
    tensors.push(
      tensor(`${f}_Readout`, [1, T, 5, 4], ['B', 'T', 'Vocab', 'ReadoutField'], readout, 'Actual product0,product1,sum,logit at every position and all five classes.'),
      tensor(`${f}_Logits`, [1, T, 5], ['B', 'T', 'Vocab'], logits, 'All actual logits, including inactive merge columns; only active last-row logits select.'),
      tensor(`${f}_ClassMaxima`, [1, T], ['B', 'T'], maxima, 'Actual Math.max over allowed logits; mixed signed zeros prefer +0.'),
      tensor(`${f}_ClassShifted`, [1, T, A], ['B', 'T', 'ActiveClass'], shifted, 'Only executed allowed-class exp arguments, in position/ActiveIndices order; no fabricated inactive argument.'),
      tensor(`${f}_ClassTerms`, [1, T, 5], ['B', 'T', 'Vocab'], terms, 'Actual allowed exp outputs and literal inactive +0 policy terms.'),
      tensor(`${f}_ClassPartials`, [1, T, 5], ['B', 'T', 'Vocab'], partials, 'Functional reconstruction of identical ordered +0 term folds, including inactive zero terms; no native recomputation.'),
      tensor(`${f}_ClassDenominators`, [1, T], ['B', 'T'], denominators, 'Actual final ordered denominator supplied by stableSoftmax.'),
      tensor(`${f}_Probabilities`, [1, T, 5], ['B', 'T', 'Vocab'], probabilities, 'Actual five term/denominator divisions, including inactive exact zero probabilities.'),
    );
    let index = activeIndices[0];
    for (const c of activeIndices) if (logits[5 * (T - 1) + c] > logits[5 * (T - 1) + index]) index = c;
    const tokenId = IDS[index], logit = logits[5 * (T - 1) + index], probability = probabilities[5 * (T - 1) + index];
    const candidates: Record<string, number> = { position: T - 1 };
    for (let c = 0; c < 5; c++) { candidates[`logit${c}`] = logits[5 * (T - 1) + c]; candidates[`allowed${c}`] = allowed[c] ? 1 : 0; candidates[`p${c}`] = probabilities[5 * (T - 1) + c]; }
    work.add(`${f}_select`, 'Choose the actual last-row active logit maximum', 'strict greater scan over ascending active public IDs; retain first on exact tie',
      'Rounded probabilities never choose the token. Inactive logits remain visible candidates with allowed=0. The chosen probability is copied from the saved actual distribution.', candidates, { index, tokenId, logit, probability });
    selectedIDs.push(tokenId); logicalIDs = [...observed, tokenId];
    eos = tokenId === EOS ? 1 : 0; budget = !eos && selectedIDs.length === state.outputs ? 1 : 0;
    const continuing = !eos && !budget ? 1 : 0;
    const before: Record<string, number> = { beforeCount: observed.length, selectedId: tokenId, requestedOutputs: state.outputs };
    observed.forEach((id, i) => { before[`id${i}`] = id; });
    const after: Record<string, number> = { afterCount: logicalIDs.length, decisions: selectedIDs.length, eos, budget, continueForward: continuing };
    logicalIDs.forEach((id, i) => { after[`id${i}`] = id; });
    const disposition = eos ? 'EOS: stop before forwarding the selected control ID; it emits no bytes.' : budget ? 'Budget: stop before forwarding the final pending selected ID.' : 'Continue: append this actual ID without retokenization, then recompute the full observed prefix uncached.';
    dispositions.push(disposition);
    work.add(`${f}_disposition`, 'Append the actual selected ID and decide whether another forward exists', 'logicalAfter=observedBefore+[selectedId]; stop=EOS before budget; continue only when neither', disposition, before, after);
    tensors.push(
      tensor(`${f}_Selection`, [4], ['SelectionField'], [index, tokenId, logit, probability], 'Actual selected class index and public ID are VALUE; selected logit and probability are unchanged WORD copies.'),
      integers(`${f}_AfterIds`, [logicalIDs.length], ['LogicalToken'], logicalIDs, 'Actual complete logical IDs after this decision, including its unforwarded tail; EOS can occur only at the final tail.'),
    );
    lastIndex = index; lastLogit = logit; lastProbability = probability;
    if (!continuing) break;
  }
  const decoded = decodeBPEIDs(logicalIDs, rules, eos, `${prefix}_decode`, work);
  tensors.push(
    integers(`${prefix}_LogicalIds`, [logicalIDs.length], ['LogicalToken'], logicalIDs, 'Actual prompt plus actual selected IDs, passed once to final real BPE decoding.'),
    integers(`${prefix}_SelectedIds`, [selectedIDs.length], ['Decision'], selectedIDs, 'Actual selected public IDs in generation order, including tail EOS if selected.'),
    integers(`${prefix}_DecodedBytes`, [decoded.bytes.length], ['Bytes'], decoded.bytes, 'Actual concatenated BPE ID expansions passed to strict UTF-8 decoding, not copied from original text.'),
  );
  const nativeTensorIds: string[] = [];
  for (let offset = 0, chunk = 0; offset < natives.length; offset += 64, chunk++) {
    const leaves = natives.slice(offset, offset + 64), argumentId = `${prefix}_NativeArguments${chunk}`, kindId = `${prefix}_NativeKinds${chunk}`;
    nativeTensorIds.push(argumentId, kindId);
    tensors.push(
      tensor(argumentId, [leaves.length, 2], ['Native', 'NativeField'], leaves.flatMap(leaf => [leaf.input, leaf.output]), 'Contiguous global native input/output WORD copies, chunks of at most64 in nativeIds order; no native evaluation while serializing.'),
      integers(kindId, [leaves.length], ['Native'], leaves.map(leaf => leaf.kind === 'sqrt' ? 0 : 1), 'Aligned VALUE native kind codes: sqrt=0, exp=1; global occurrence offset is64 times the chunk index.'),
    );
  }
  const summary = {
    promptTokens: ids.length, decisions: selectedIDs.length, forwardPasses: selectedIDs.length, observedTokens,
    logicalTokens: logicalIDs.length, decodedBytes: decoded.bytes.length, decodedUnits: decoded.decoded.length,
    eos, budgetReached: budget, lastTokenId: selectedIDs[selectedIDs.length - 1], lastClassIndex: lastIndex, lastLogit, lastProbability,
    activeClasses: A, blockCount: 2, featureWidth: 2, hiddenWidth: 3,
    sqrtCalls: natives.filter(leaf => leaf.kind === 'sqrt').length, expCalls: natives.filter(leaf => leaf.kind === 'exp').length,
    nativeElementaryCalls: natives.length, frames: work.steps.length + 1, tensorCount: tensors.length,
  };
  work.add(`${prefix}_finish`, 'Retain the actual decoded output and complete source counts', 'copy last selection, stop disposition, actual decoded byte/unit counts and saved evidence sizes',
    'The final selected tail is decoded but never forwarded. These are source-graph counts, not measured timing, quality or hardware instruction counts. Every copied frame is retained; nothing is truncated to fit the512 limit.',
    { index: lastIndex, tokenId: selectedIDs[selectedIDs.length - 1], logit: lastLogit, probability: lastProbability, decodedBytes: decoded.bytes.length, decodedUnits: decoded.decoded.length }, summary);
  Object.assign(texts, {
    input: state.text, decoded: decoded.decoded, corpus: 'abab', stopReason: eos ? 'EOS' : 'budget', dispositions,
    rawFields: [...RAW_FIELDS], rawNumericFields: [...NUMERIC_FIELDS], vocabularyLabels: ['a', 'b', 'ab', 'abab', 'EOS'],
    gainFields: ['q', 'k', 'v', 'o', 'f'], readoutFields: ['product0', 'product1', 'sum', 'logit'], selectionFields: ['index', 'tokenId', 'logit', 'probability'],
    nativeIds: natives.map(leaf => leaf.id), nativeKinds: natives.map(leaf => leaf.kind), nativeFields: ['input', 'output'], nativeTensorIds,
    summaryFields: Object.keys(summary),
    inputPolicy: 'Exact raw19 own-data plain/null-prototype record. Acquire all descriptors, inspect all, text type, all18 finite numbers, raw-order domains, outer UTF16<=2; one actual strict evaluateIV39 BPE/codec record; actual bytes<=2 before a/b alphabet, nonempty and active1..2 observed IDs; ASCII prefix last. Counts normalize -0 to +0; remaining16 numeric words preserve -0. No trimming, normalization, coercion, partial defaults or truncation.',
    architecturePolicy: 'Hand-set untrained E5/U5 in ascending public-ID order. Each actual forward gathers all observed IDs, adds absolute position once, then calls unchanged IV59 decoderBlock twice. Block2 consumes real block1 output words. D2,H1,Dk2,Dv2,M3,epsilon1/4. Compute all five logits and active-class distributions at every observed position.',
    headPolicy: 'Two separate products, direct sum and bias last for each class. Unchanged stableSoftmax uses Math.max over allowed classes, allowed-only shifted exp, literal +0 inactive terms, an ordered +0 fold over all five terms and five divisions. ClassShifted contains only active occurrences. Last-row greedy compares actual logits with strict greater over ascending active IDs, so lowest active public ID wins exact ties.',
    generationPolicy: 'One or two decisions unless EOS stops sooner. Append actual public ID without retokenization. Recompute full prefix only for a remaining decision. EOS wins stop precedence and is never forwarded; the final budget tail is never forwarded. Final decodeBPEIDs expands the actual complete logical stream once and strictly reconstructs its bytes. No cached engine or generated-string lookup exists.',
    nativePolicy: 'Forward order: complete block1 ledger, complete block2 ledger, head exp in position/active-class order. Native IDs/kinds/arguments/results and all block duplicates are retained. Shifted arguments and softmax partials are same-immutable-operand functional reconstructions, never physical instruction attestation. Serialization performs no sqrt/exp. Global native tensors use contiguous chunks<=64 to retain up to67 occurrences without violating platform dimensions.',
    nativeAdmissionPolicy: 'Future independent authority must bind each occurrence ID/kind/input WORD before admitting its own positive finite sqrt or exp output within four ordered binary64 words of isolated RN-even reference; sqrt input[1/4,4096], exp input[-256,0], exp(+0/-0)=+1 exactly. TS and canonical admit their own leaves; no bitwise cross-libm parity or whole-output tolerance is assumed.',
    rolePolicy: 'WORD: all sixteen real raw fields, E/U/bias/gains/features/positions, float arithmetic/native/logit/probability/partial results and their copies. VALUE: merges,outputs,public IDs,class/position/feature indices,dimensions,masks,flags,bytes,UTF16/scalars,rule counts/ranks,source counts. Raw float tensor cells0,1 alone are VALUE. Selection cells0,1 VALUE; cells2,3 WORD. All other float64 cells WORD, all int32/bool cells VALUE. Frame aliases inherit original roles; inactive floating policy zeros remain WORD.',
    copyPolicy: 'All computation and codec/scalar/native evidence is completed and snapshotted privately before publishing any external frame. Each callback receives only frozen detached six-field frames. Every tokenizer frame/tensor/text is copied once under prefix_tokenizer, and its whole actual output record is copied in one frame. All block tensors/texts survive with unique forward/block prefixes. No StepRecord.state or hidden state field is used.',
    emptyPolicy: 'Successful prompts/decisions/native/decoded-byte families are nonempty. At merges0, actual tokenizer rule/candidate/pass families are absent exactly as in IV39: no zero-size tensor or padding row is invented. Inactive head shifted/native occurrences are absent by policy, while full logits/terms/probabilities remain present. EOS has no byte/feature/native row.',
    closurePolicy: 'Static TS closure: iv66,capstone,decoder,p09 iv39/bpe/text/unicode,p06 heads,p07 components/ffn,platform numerics/trace. No loader, module cache, compatible KV cache, network, API framework, dependency change, RNG, log, sin, cos, timer, optimizer, gradient or training path is added.',
    limitsPolicy: 'Prompt UTF16<=2 and actual a/b bytes1..2; merges0..2; outputs1..2; forwarded T<=3; logical IDs<=4; decoded bytes<=10. Full real block and codec work stays under512 frames by the manual source-family proof in H_AUTHOR_NOTES. The older one-block/cache paper is a different model. IV60-65 variants, quantization, timings and evaluation are not computed in this run.',
    validationPolicy: 'SOURCE IMPLEMENTATION ONLY. All checks/imports/parsers/counters/numerical programs/tests/type/build/browser/accessibility/offline checks are UNRUN under the FluxGeo hold. Actual owner adoption and independent full-record/source/native validation remain pending. The owner-provided strict evaluateIV39 entry preserves unknown codec exceptions; only exact known stage/class/code/reason faults normalize.',
    provenance: 'Owner-selected IV66 hand-set toy composed from unchanged real IV39 BPE/strict codecs and two unchanged IV59 blocks; no external model, training dataset or learned capability claim.',
  });
  const evaluated = snapshot({ state, summary, natives, tensors, texts });
  const frames = snapshot(work.steps);
  for (const frame of frames) trace.add(frame.id, frame.label, frame.equation, frame.explanation, frame.inputs, frame.outputs);
  return evaluated;
}
