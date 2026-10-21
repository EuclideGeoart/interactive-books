import { NumericalFault, type TensorRecord } from '../../../platform/numerics';
import { EOS, integerTensor, type TextState, type TextTrace } from './text';
import { appendEOS, integerArray, utf8Decode, utf8Encode } from './unicode';

export const BPE_BYTE_BOUND = 24;
export const MERGE_BASE = 256;
export const MERGE_BOUND = 4;
export interface BPERule { id: number; left: number; right: number; bytes: number[] }
export interface BPEState { corpus: string; text: string; merges: number; eos: number }
interface Candidate { left: number; right: number; frequency: number }
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }

function ownFields(value: object, keys: string[], label: string): void {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid(`${label} must be a plain object.`);
  const actual = Reflect.ownKeys(value);
  if (actual.length !== keys.length || actual.some(key => typeof key !== 'string' || !keys.includes(key)))
    invalid(`${label} must have exactly ${keys.join(', ')} as own fields.`);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${key} must be an own data field, not an accessor.`);
  }
}
function denseData(values: unknown, limit: number, label: string): asserts values is unknown[] {
  if (!Array.isArray(values)) invalid(`${label} must be an actual array.`);
  if (values.length > limit) throw new NumericalFault('UNSUPPORTED_SIZE', `${label} exceeds ${limit} entries.`);
  for (let i = 0; i < values.length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(values, String(i));
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}[${i}] must be an own data entry, not a hole or accessor.`);
  }
}
function bytesInput(bytes: number[]): void {
  denseData(bytes, BPE_BYTE_BOUND, 'BPE bytes');
  integerArray(bytes, 255, BPE_BYTE_BOUND, 'BPE bytes');
}
function budget(merges: number): void {
  if (typeof merges !== 'number' || !Number.isFinite(merges)) throw new NumericalFault('NONFINITE', 'merges must be an actual finite number.');
  if (!Number.isInteger(merges) || merges < 0 || merges > MERGE_BOUND) invalid('merges must be an integer from 0 to 4.');
}
function eosFlag(eos: number): void { if (eos !== 0 && eos !== 1) invalid('eos must be numeric 0 or 1.'); }

export function bpeState(state: TextState): BPEState {
  ownFields(state, ['corpus', 'text', 'merges', 'eos'], 'state');
  for (const key of ['corpus', 'text']) if (typeof state[key] !== 'string') invalid(`${key} must be an actual string, without coercion.`);
  budget(state.merges as number);
  if (typeof state.eos !== 'number' || !Number.isFinite(state.eos)) throw new NumericalFault('NONFINITE', 'eos must be an actual finite number.');
  eosFlag(state.eos);
  return { corpus: state.corpus as string, text: state.text as string, merges: state.merges as number, eos: state.eos };
}

export function encodeBounded(text: string, field: 'corpus' | 'text', prefix: string, trace: TextTrace): ReturnType<typeof utf8Encode> {
  if (typeof text !== 'string') invalid(`${field} must be an actual string, without coercion.`);
  if (text.length > BPE_BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', `${field}: more than 24 UTF-16 units necessarily exceeds this 24-byte field.`);
  let encoded: ReturnType<typeof utf8Encode>;
  try { encoded = utf8Encode(text, prefix, trace); }
  catch (error) {
    // The reused helper's 32-byte bound can fire before our 24-byte check (for example nine foxes).
    if (error instanceof NumericalFault && error.code === 'UNSUPPORTED_SIZE')
      throw new NumericalFault('UNSUPPORTED_SIZE', `${field}: the actual UTF-8 encoding exceeds 24 bytes; shorten this field explicitly.`);
    throw error;
  }
  if (encoded.bytes.length > BPE_BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', `${field}: the actual UTF-8 encoding exceeds 24 bytes; shorten this field explicitly.`);
  return encoded;
}

function ruleTable(rules: BPERule[]): Map<number, number[]> {
  denseData(rules, MERGE_BOUND, 'BPE rules');
  // Validate descriptors throughout the table before reading any caller-supplied field or byte entry.
  for (const rule of rules) {
    ownFields(rule, ['id', 'left', 'right', 'bytes'], 'rule');
    denseData(rule.bytes, BPE_BYTE_BOUND, 'Rule bytes');
  }
  const expansions = new Map<number, number[]>(), pairs = new Set<string>();
  for (let rank = 0; rank < rules.length; rank++) {
    const rule = rules[rank], expectedID = MERGE_BASE + rank;
    if (typeof rule.id !== 'number' || rule.id !== expectedID) invalid(`Rule ${rank} must have ID ${expectedID}.`);
    const operands: number[][] = [];
    for (const operand of [rule.left, rule.right]) {
      if (typeof operand !== 'number' || !Number.isInteger(operand) || operand < 0 || operand >= expectedID)
        invalid('Each rule operand must be a byte ID or an earlier merge ID.');
      const expansion = operand <= 255 ? [operand] : expansions.get(operand);
      if (!expansion) invalid('Each rule operand must be a byte ID or an earlier merge ID.');
      operands.push(expansion);
    }
    const pair = `${rule.left},${rule.right}`;
    if (pairs.has(pair)) invalid('Duplicate BPE rule pairs are not allowed.');
    pairs.add(pair);
    integerArray(rule.bytes, 255, BPE_BYTE_BOUND, 'Rule bytes');
    const expected = [...operands[0], ...operands[1]];
    if (expected.length > BPE_BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', 'A rule expansion exceeds 24 bytes.');
    if (expected.length !== rule.bytes.length || expected.some((byte, i) => byte !== rule.bytes[i])) invalid('Rule bytes must equal the left expansion followed by the right expansion.');
    expansions.set(rule.id, expected);
  }
  return expansions;
}
function sorted(candidates: Candidate[]): Candidate[] { return [...candidates].sort((a, b) => a.left - b.left || a.right - b.right); }
function saveIDs(tensors: TensorRecord[], id: string, ids: number[], provenance: string): void {
  tensors.push(...integerTensor(id, 'Tokens', ids, provenance));
}
function saveCandidates(tensors: TensorRecord[], stem: string, candidates: Candidate[]): void {
  tensors.push(
    ...integerTensor(`${stem}Left`, 'Candidates', candidates.map(pair => pair.left), 'Numeric tuple order: left ID, then right ID; aligned candidate columns.'),
    ...integerTensor(`${stem}Right`, 'Candidates', candidates.map(pair => pair.right), 'Right ID in the same sorted candidate order.'),
    ...integerTensor(`${stem}Frequency`, 'Candidates', candidates.map(pair => pair.frequency), 'Actual adjacent-pair frequency, including overlapping occurrences.'),
  );
}
function replacePass(ids: number[], rule: BPERule, rank: number, stage: 'train' | 'encode', trace: TextTrace, tensors: TensorRecord[]): number[] {
  const stem = `${stage === 'train' ? 'Train' : 'Encode'}R${rank}`, result: number[] = [];
  saveIDs(tensors, `${stem}Before`, ids, 'Complete current token list before this nonoverlapping left-to-right pass.');
  for (let position = 0; position < ids.length;) {
    const matched = ids[position] === rule.left && ids[position + 1] === rule.right ? 1 : 0;
    const consumed = matched ? 2 : 1, id = matched ? rule.id : ids[position], nextPosition = position + consumed;
    const inputs = { rank, position, inputLength: ids.length, left: rule.left, right: rule.right, newID: rule.id, currentID: ids[position], nextID: position + 1 < ids.length ? ids[position + 1] : -1, outputLength: result.length };
    result.push(id);
    trace.add(`${stage}_replace_${rank}_${position}`, `${stage}: rank ${rank}, current-token position ${position}`,
      'matched=(currentID=left and nextID=right); emit matched?newID:currentID; consumed=matched?2:1; nextPosition=position+consumed',
      'Positions index the current token list, not original bytes. A match consumes two tokens and emits one; a nonmatch copies one token. Advancing past both matched operands prevents overlapping replacements. The complete pass snapshots and position/consumed/nextPosition retain every scan; nextID -1 means no next token, never a token or padding item.',
      inputs, { matched, id, consumed, nextPosition, outputLength: result.length });
    position = nextPosition;
  }
  saveIDs(tensors, `${stem}After`, result, 'Complete actual output token list after this rank; no padding or truncation.');
  return result;
}

export function trainBPE(bytes: number[], merges: number, trace: TextTrace, tensors: TensorRecord[]): { ids: number[]; rules: BPERule[] } {
  budget(merges); bytesInput(bytes);
  let ids = [...bytes];
  const rules: BPERule[] = [], expansions = new Map<number, number[]>();
  saveIDs(tensors, 'TrainInitialIDs', ids, 'Initial training byte IDs, one ID for each actual corpus byte.');
  for (let rank = 0; rank < merges; rank++) {
    if (ids.length < 2) {
      trace.add('train_stop', 'Stop: fewer than two training tokens remain', 'length<2 means no adjacent pair exists',
        'This is one real early stop, not a fabricated merge. A zero requested budget does not enter training at all.',
        { rank, length: ids.length, requestedMerges: merges }, { actualMerges: rules.length });
      break;
    }
    const counts: Candidate[] = [];
    for (let position = 0; position + 1 < ids.length; position++) {
      const left = ids[position], right = ids[position + 1];
      let pair = counts.find(candidate => candidate.left === left && candidate.right === right);
      if (!pair) { pair = { left, right, frequency: 0 }; counts.push(pair); }
      const countBefore = pair.frequency; pair.frequency++;
      trace.add(`train_count_${rank}_${position}`, `Count round ${rank} pair at current-token position ${position}`,
        'frequency(left,right)=previous frequency+1; next counting position=position+1',
        'Count every adjacent occurrence, including overlaps. The table starts empty each round. In aaaa, aa occurs at positions 0, 1 and 2 even though replacement will consume only two disjoint pairs.',
        { rank, position, left, right, countBefore }, { countAfter: pair.frequency, distinctPairs: counts.length });
    }
    const candidates = sorted(counts);
    saveCandidates(tensors, `TrainR${rank}Candidate`, candidates);
    let best: Candidate | undefined;
    candidates.forEach((candidate, candidateIndex) => {
      const bestLeft = best?.left ?? -1, bestRight = best?.right ?? -1, bestFrequency = best?.frequency ?? 0;
      const frequencyGreater = candidate.frequency > bestFrequency ? 1 : 0;
      const frequencyEqual = candidate.frequency === bestFrequency ? 1 : 0;
      const lexSmaller = best && (candidate.left < best.left || (candidate.left === best.left && candidate.right < best.right)) ? 1 : 0;
      const take = !best || frequencyGreater || (frequencyEqual && lexSmaller) ? 1 : 0;
      if (take) best = candidate;
      trace.add(`train_compare_${rank}_${candidateIndex}`, `Compare round ${rank} candidate ${candidateIndex}`,
        'take=first candidate or greater frequency or (equal frequency and numerically smaller (left,right))',
        'Compare integer IDs, left first and then right, not string keys or encounter order. Candidate columns use numeric tuple order. The first comparison uses best IDs -1 and frequency 0 as an explicit empty-best sentinel.',
        { candidateIndex, left: candidate.left, right: candidate.right, frequency: candidate.frequency, bestLeft, bestRight, bestFrequency },
        { take, frequencyGreater, frequencyEqual, lexSmaller, bestLeft: best!.left, bestRight: best!.right, bestFrequency: best!.frequency });
    });
    const winner = best!;
    const id = MERGE_BASE + rank;
    trace.add(`train_select_${rank}`, `Select round ${rank} winning pair`, 'newID=256+rank; select greatest frequency, then smallest numeric pair',
      'Frequency 1 is eligible. Requested merges are a budget; actual merges stop early only when no adjacent pair remains.',
      { rank, currentLength: ids.length, candidateCount: candidates.length }, { id, left: winner.left, right: winner.right, frequency: winner.frequency });
    const leftBytes = winner.left <= 255 ? [winner.left] : expansions.get(winner.left)!;
    const rightBytes = winner.right <= 255 ? [winner.right] : expansions.get(winner.right)!;
    const bytes = [...leftBytes, ...rightBytes], rule: BPERule = { id, left: winner.left, right: winner.right, bytes };
    const outputs: Record<string, number> = { byteWidth: bytes.length };
    const inputs: Record<string, number> = { id, left: rule.left, right: rule.right, leftWidth: leftBytes.length, rightWidth: rightBytes.length };
    leftBytes.forEach((byte, i) => { inputs[`leftByte${i}`] = byte; });
    rightBytes.forEach((byte, i) => { inputs[`rightByte${i}`] = byte; });
    bytes.forEach((byte, i) => { outputs[`byte${i}`] = byte; });
    trace.add(`train_rule_${rank}`, `Build rule ${rank} byte expansion`, 'new bytes=left bytes followed by right bytes',
      'Both operands are bytes or earlier merge IDs. Their complete concatenation defines the new ID and cannot create a cycle. A piece may end inside a UTF-8 scalar, so its label uses ID and exact JSON bytes.',
      inputs, outputs);
    rules.push(rule); expansions.set(id, [...bytes]);
    ids = replacePass(ids, rule, rank, 'train', trace, tensors);
  }
  saveIDs(tensors, 'CorpusIDs', ids, 'Final learned corpus token IDs; corpus training never contains EOS.');
  tensors.push(
    ...integerTensor('RuleIDs', 'Rules', rules.map(rule => rule.id), 'Learned IDs in ascending rank, ID=256+rank.'),
    ...integerTensor('RuleLeft', 'Rules', rules.map(rule => rule.left), 'Left operand ID for each learned rank.'),
    ...integerTensor('RuleRight', 'Rules', rules.map(rule => rule.right), 'Right operand ID for each learned rank.'),
  );
  for (const rule of rules) tensors.push(...integerTensor(`Rule${rule.id}Bytes`, 'Bytes', rule.bytes, 'Actual concatenated operand bytes; the piece alone need not be valid UTF-8.'));
  return { ids, rules };
}

export function encodeBPE(bytes: number[], rules: BPERule[], eos: number, trace: TextTrace, tensors: TensorRecord[]): number[] {
  ruleTable(rules); eosFlag(eos); bytesInput(bytes);
  let ids = [...bytes];
  saveIDs(tensors, 'EncodeInitialIDs', ids, 'Initial target byte IDs before any ranked application.');
  rules.forEach((rule, rank) => { ids = replacePass(ids, rule, rank, 'encode', trace, tensors); });
  appendEOS(ids, eos, 'target', trace);
  saveIDs(tensors, 'TargetIDs', ids, 'Final target token IDs after all learned ranks, then optional unique EOS tail.');
  return ids;
}

export function decodeBPEIDs(ids: number[], rules: BPERule[], eos: number, prefix: string, trace: TextTrace): { bytes: number[]; decoded: string } {
  const expansions = ruleTable(rules); eosFlag(eos);
  denseData(ids, BPE_BYTE_BOUND + 1, 'BPE token IDs');
  integerArray(ids, EOS, BPE_BYTE_BOUND + 1, 'BPE token IDs');
  const hasTail = ids.length > 0 && ids[ids.length - 1] === EOS;
  if (hasTail !== (eos === 1) || ids.slice(0, hasTail ? -1 : ids.length).includes(EOS)) invalid('EOS must occur exactly once at the tail when eos=1, and nowhere when eos=0.');
  const content = ids.slice(0, hasTail ? -1 : ids.length), bytes: number[] = [];
  for (const id of content) if (!(id <= 255 || expansions.has(id))) invalid(`Unknown or inactive BPE ID ${id}.`);
  content.forEach((id, index) => {
    const expansion = id <= 255 ? [id] : expansions.get(id)!, byteOffset = bytes.length;
    bytes.push(...expansion);
    if (bytes.length > BPE_BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', 'Decoded BPE expansions exceed 24 bytes.');
    const outputs: Record<string, number> = { byteOffset, byteWidth: expansion.length };
    expansion.forEach((byte, i) => { outputs[`byte${i}`] = byte; });
    trace.add(`${prefix}_expand_${index}`, `${prefix}: expand ID at token ${index}`, 'ID → validated byte expansion',
      'Byte IDs expand to their own byte; learned IDs expand to their validated concatenated bytes. Concatenate every expansion before strict UTF-8 decoding; no replacement-character guess or input copy is used.',
      { index, id }, outputs);
  });
  if (eos === 1) trace.add(`${prefix}_strip_eos`, `${prefix}: strip explicit tail EOS`, 'EOS emits no text bytes',
    'The decoder has validated the unique required tail marker. Its empty expansion is a control convention, not a lost source character.',
    { index: ids.length - 1, id: EOS }, { stripped: 1 });
  return { bytes, decoded: utf8Decode(bytes, prefix, trace) };
}
