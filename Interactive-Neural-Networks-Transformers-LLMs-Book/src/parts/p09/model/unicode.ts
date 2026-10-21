import { NumericalFault } from '../../../platform/numerics';
import { BYTE_BOUND, CHARACTER_BASE, EOS, textTrace, type TextTrace } from './text';

export const SUBWORDS = [
  { id: 384, label: 'low', bytes: [108, 111, 119] },
  { id: 385, label: 'lower', bytes: [108, 111, 119, 101, 114] },
  { id: 386, label: 'lowest', bytes: [108, 111, 119, 101, 115, 116] },
  { id: 387, label: 'er', bytes: [101, 114] },
  { id: 388, label: 'est', bytes: [101, 115, 116] },
  { id: 389, label: 'ing', bytes: [105, 110, 103] },
  { id: 390, label: 'a', bytes: [97] },
  { id: 391, label: 'ab', bytes: [97, 98] },
] as const;
const invalid = (reason: string): never => { throw new NumericalFault('INVALID_INPUT', reason); };
const scalar = (cp: number) => Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff);
export function integerArray(values: number[], max: number, limit: number, label: string): void {
  if (!Array.isArray(values)) invalid(`${label} must be an actual array.`);
  if (values.length > limit) throw new NumericalFault('UNSUPPORTED_SIZE', `${label} exceeds ${limit} entries.`);
  for (let i = 0; i < values.length; i++)
    if (!Object.hasOwn(values, i) || typeof values[i] !== 'number' || !Number.isInteger(values[i]) || values[i] < 0 || values[i] > max)
      invalid(`${label}[${i}] must be an own integer from 0 to ${max}.`);
}
function flag(eos: number): void { if (eos !== 0 && eos !== 1) invalid('eos must be numeric 0 or 1.'); }
function vocabulary(limit: number): void { if (!Number.isInteger(limit) || limit < 0 || limit > 8) invalid('vocabLimit must be an integer from 0 to 8.'); }
function units(cp: number): number[] {
  return cp <= 0xffff ? [cp] : [0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 1023)];
}
function scalarBytes(cp: number): number[] {
  if (cp <= 0x7f) return [cp];
  if (cp <= 0x7ff) return [0xc0 | (cp >> 6), 0x80 | (cp & 63)];
  if (cp <= 0xffff) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
  return [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
}
export function utf8Encode(text: string, prefix = 'source', trace: TextTrace = textTrace()) {
  if (typeof text !== 'string') invalid('UTF-8 input must be an actual string.');
  if (text.length > BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', 'More than 32 UTF-16 units necessarily exceeds this 32-byte lab.');
  const codePoints: number[] = [], offsets: number[] = [], widths: number[] = [], byteOffsets: number[] = [], byteWidths: number[] = [], bytes: number[] = [];
  // Scan all UTF-16 first so malformed surrogates precede the actual byte-bound check.
  for (let offset = 0; offset < text.length;) {
    const first = text.charCodeAt(offset); let cp = first, width = 1;
    if (first >= 0xd800 && first <= 0xdbff) {
      const low = text.charCodeAt(offset + 1);
      if (!(low >= 0xdc00 && low <= 0xdfff)) invalid(`Unpaired high surrogate at UTF-16 offset ${offset}.`);
      cp = (first - 0xd800) * 1024 + (low - 0xdc00) + 0x10000; width = 2;
    } else if (first >= 0xdc00 && first <= 0xdfff) invalid(`Unpaired low surrogate at UTF-16 offset ${offset}.`);
    codePoints.push(cp); offsets.push(offset); widths.push(width); offset += width;
  }
  for (let i = 0; i < codePoints.length; i++) {
    const cp = codePoints[i], expansion = scalarBytes(cp), byteOffset = bytes.length;
    byteOffsets.push(byteOffset); byteWidths.push(expansion.length); bytes.push(...expansion);
    const inputs: Record<string, number> = { scalarIndex: i, utf16Offset: offsets[i], utf16Width: widths[i], codePoint: cp, unit0: text.charCodeAt(offsets[i]) };
    if (widths[i] === 2) inputs.unit1 = text.charCodeAt(offsets[i] + 1);
    const outputs: Record<string, number> = { byteOffset, byteWidth: expansion.length };
    expansion.forEach((byte, j) => { outputs[`payload${j}`] = expansion.length === 1 ? byte : byte & (j === 0 ? (expansion.length === 2 ? 31 : expansion.length === 3 ? 15 : 7) : 63); });
    expansion.forEach((byte, j) => { outputs[`byte${j}`] = byte; });
    trace.add(`${prefix}_scalar_${i}`, `Encode scalar ${i}: U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
      'supplementary cp=(high−55296)*1024+(low−56320)+65536; split cp into payload groups; add UTF-8 prefix bits',
      'A continuation byte has prefix 10 and six payload bits (base 64). Lead prefixes are 0, 110, 1110 or 11110. UTF-16 offsets count storage units, not perceived characters. No normalization or BOM stripping occurs.', inputs, outputs);
  }
  if (bytes.length > BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual UTF-8 encoding exceeds 32 bytes; shorten the input explicitly.');
  return { bytes, codePoints, offsets, widths, byteOffsets, byteWidths };
}

export function utf8Decode(bytes: number[], prefix = 'utf8', trace: TextTrace = textTrace()): string {
  integerArray(bytes, 255, BYTE_BOUND, 'UTF-8 bytes');
  let decoded = '', scalarIndex = 0;
  for (let offset = 0; offset < bytes.length; scalarIndex++) {
    const lead = bytes[offset];
    const width = lead <= 0x7f ? 1 : lead >= 0xc2 && lead <= 0xdf ? 2 : lead >= 0xe0 && lead <= 0xef ? 3 : lead >= 0xf0 && lead <= 0xf4 ? 4 : 0;
    if (!width) invalid(`Invalid UTF-8 lead at byte ${offset}.`);
    if (offset + width > bytes.length) invalid(`Truncated UTF-8 sequence at byte ${offset}.`);
    const inputs: Record<string, number> = { scalarIndex, byteOffset: offset, byteWidth: width };
    const outputs: Record<string, number> = {};
    let cp = 0;
    for (let j = 0; j < width; j++) {
      const byte = bytes[offset + j];
      if (j > 0 && (byte < 0x80 || byte > 0xbf)) invalid(`Invalid continuation byte at ${offset + j}.`);
      inputs[`byte${j}`] = byte;
      const payload = width === 1 ? byte : byte & (j === 0 ? (width === 2 ? 31 : width === 3 ? 15 : 7) : 63);
      outputs[`payload${j}`] = payload; cp = cp * 64 + payload; outputs[`accumulator${j}`] = cp;
    }
    const minimum = width === 1 ? 0 : width === 2 ? 0x80 : width === 3 ? 0x800 : 0x10000;
    if (cp < minimum || !scalar(cp)) invalid(`Overlong, surrogate or out-of-range scalar at byte ${offset}.`);
    const utf16 = units(cp); outputs.codePoint = cp; outputs.utf16Width = utf16.length;
    utf16.forEach((unit, j) => { outputs[`unit${j}`] = unit; });
    decoded += String.fromCharCode(...utf16);
    trace.add(`${prefix}_decode_${scalarIndex}`, `Decode UTF-8 scalar ${scalarIndex}`,
      'accumulator=previous*64+payload; reconstruct UTF-16 units from the validated scalar',
      'Remove lead/continuation prefixes, combine payloads in byte order, reject non-shortest encodings and invalid scalars, then append actual reconstructed units. U+FEFF and noncharacters are preserved.', inputs, outputs);
    offset += width;
  }
  return decoded;
}

function stripEOS(ids: number[], eos: number): number[] {
  flag(eos); integerArray(ids, CHARACTER_BASE + 0x10ffff, BYTE_BOUND + 1, 'Token IDs');
  const hasTail = ids.length > 0 && ids[ids.length - 1] === EOS;
  if (hasTail !== (eos === 1) || ids.slice(0, hasTail ? -1 : ids.length).includes(EOS)) invalid('EOS must occur exactly once at the tail when eos=1, and nowhere when eos=0.');
  return hasTail ? ids.slice(0, -1) : [...ids];
}
export function appendEOS(ids: number[], eos: number, prefix: string, trace: TextTrace): void {
  flag(eos);
  if (eos === 1) {
    const index = ids.length; ids.push(EOS);
    trace.add(`${prefix}_eos`, `${prefix}: append explicit EOS`, 'id=512', 'Only this flag appends EOS; literal text such as <eos> remains ordinary input.', { index, eos }, { id: EOS });
  }
}
function eosRecord(ids: number[], eos: number, prefix: string, trace: TextTrace): void {
  if (eos === 1) trace.add(`${prefix}_strip_eos`, `${prefix}: strip explicit tail EOS`, 'EOS emits no text bytes', 'The decoder has validated the whole ID stream and the required unique tail marker.', { index: ids.length - 1, id: EOS }, { stripped: 1 });
}
export function decodeByteIDs(ids: number[], eos: number, prefix = 'byte', trace: TextTrace = textTrace()) {
  return decodePieces(ids, eos, 0, false, prefix, trace);
}
export function decodeSubwordIDs(ids: number[], eos: number, limit: number, prefix = 'subword', trace: TextTrace = textTrace()) {
  vocabulary(limit); return decodePieces(ids, eos, limit, true, prefix, trace);
}
function decodePieces(ids: number[], eos: number, limit: number, subwords: boolean, prefix: string, trace: TextTrace) {
  const content = stripEOS(ids, eos), bytes: number[] = [];
  content.forEach((id, index) => {
    const entry = subwords ? SUBWORDS.slice(0, limit).find(piece => piece.id === id) : undefined;
    if (!(id <= 255 || entry)) invalid(`Unknown or inactive ${prefix} ID ${id}.`);
    const expansion = entry ? [...entry.bytes] : [id], byteOffset = bytes.length;
    bytes.push(...expansion);
    if (bytes.length > BYTE_BOUND) throw new NumericalFault('UNSUPPORTED_SIZE', 'Decoded token expansions exceed 32 bytes.');
    const outputs: Record<string, number> = { byteOffset, byteWidth: expansion.length };
    expansion.forEach((byte, j) => { outputs[`byte${j}`] = byte; });
    trace.add(`${prefix}_expand_${index}`, `${prefix}: expand ID at token ${index}`, 'ID → declared byte expansion', 'Fallback byte IDs equal their byte value; active subword IDs expand to their full declared bytes. A single fallback byte may be only part of a Unicode scalar.', { index, id }, outputs);
  });
  eosRecord(ids, eos, prefix, trace);
  return { bytes, decoded: utf8Decode(bytes, prefix, trace) };
}
export function decodeCharacterIDs(ids: number[], eos: number, prefix = 'char', trace: TextTrace = textTrace()): string {
  const content = stripEOS(ids, eos); let decoded = '';
  content.forEach((id, index) => {
    const cp = id - CHARACTER_BASE;
    if (!scalar(cp)) invalid(`Character ID ${id} does not name a Unicode scalar.`);
    const utf16 = units(cp), outputs: Record<string, number> = { codePoint: cp, utf16Width: utf16.length };
    utf16.forEach((unit, j) => { outputs[`unit${j}`] = unit; });
    decoded += String.fromCharCode(...utf16);
    trace.add(`${prefix}_inverse_${index}`, `Character ID ${index}: inverse mapping`, 'codePoint=id−1024; reconstruct UTF-16 units', 'The scalar range excludes surrogate code points but includes noncharacters. The comparison vocabulary is algorithmic; no million-row matrix is allocated.', { index, id }, outputs);
  });
  eosRecord(ids, eos, prefix, trace);
  // Apply the same text bound even for externally supplied character ID streams.
  utf8Encode(decoded);
  return decoded;
}
export function greedyIDs(bytes: number[], limit: number, trace: TextTrace): number[] {
  integerArray(bytes, 255, BYTE_BOUND, 'Greedy source bytes'); vocabulary(limit);
  const ids: number[] = [];
  for (let offset = 0; offset < bytes.length;) {
    const matches = SUBWORDS.slice(0, limit).filter(entry => entry.bytes.every((byte, j) => bytes[offset + j] === byte));
    let id = bytes[offset], width = 1;
    for (const entry of matches) if (entry.bytes.length > width || (entry.bytes.length === width && (id <= 255 || entry.id < id))) { id = entry.id; width = entry.bytes.length; }
    const inputs: Record<string, number> = { byteOffset: offset, remaining: bytes.length - offset, candidateMatches: matches.length };
    matches.forEach((entry, j) => { inputs[`candidate${j}ID`] = entry.id; inputs[`candidate${j}Width`] = entry.bytes.length; });
    trace.add(`subword_decision_${ids.length}`, `Choose subword at byte offset ${offset}`, 'choose longest matching active byte expansion; tie: lowest subword ID; no match: current byte',
      'Matched candidates are listed in fixed vocabulary order. An active one-byte entry is preferred to fallback when it matches. Advance by the actual chosen byte width; spaces and unmatched Unicode bytes remain in the stream.', inputs, { id, byteWidth: width, nextByteOffset: offset + width });
    ids.push(id); offset += width;
  }
  return ids;
}
export function byteLabels(ids: number[]): string[] { return ids.map(id => id === EOS ? 'EOS (explicit control)' : `byte ${id}`); }
export function byteExpansions(ids: number[]): string[] { return ids.map(id => JSON.stringify(id === EOS ? [] : [id])); }
