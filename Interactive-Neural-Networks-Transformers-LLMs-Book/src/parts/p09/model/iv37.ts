import { NumericalFault, unavailable } from '../../../platform/numerics';
import { BYTE_BOUND, EOS, integerTensor, textResult, textState, textTrace, type TextResult, type TextState } from './text';
import { appendEOS, byteExpansions, byteLabels, decodeByteIDs, utf8Encode } from './unicode';

export const DEFAULT_IV37 = Object.freeze({ text: 'Aé🦊', eos: 0 });
export function deriveIV37(state: TextState): TextResult {
  try {
    const s = textState(state, DEFAULT_IV37), input = s.text as string, eos = s.eos as number;
    const encodingTrace = textTrace(), encoded = utf8Encode(input, 'source', encodingTrace), trace = textTrace();
    trace.add('setup', 'Count exact text storage and declare byte IDs', 'byte IDs=0..255; EOS=512; byteBound=32',
      'UTF-16 units store the input string; Unicode scalars name code points; UTF-8 uses one to four bytes per scalar. Byte IDs equal byte values by this toy vocabulary declaration.',
      { eos }, { utf16Units: input.length, scalarCount: encoded.codePoints.length, byteBound: BYTE_BOUND, EOS });
    trace.steps.push(...encodingTrace.steps);
    const ids: number[] = [];
    encoded.bytes.forEach((byte, index) => {
      ids.push(byte);
      trace.add(`byte_token_${index}`, `Byte ${index} becomes its declared token ID`, 'id=byte', 'This is a vocabulary lookup declaration, not a universal property of tokenizers or a measure of semantic similarity.', { index, byte }, { id: byte });
    });
    appendEOS(ids, eos, 'byte', trace);
    const decoded = decodeByteIDs(ids, eos, 'byte', trace), equal = decoded.decoded === input ? 1 : 0;
    if (!equal) throw new NumericalFault('INVALID_INPUT', 'Actual byte reconstruction did not equal the original text.');
    trace.add('roundtrip', 'Compare actual reconstructed text with input', 'equal=(actualDecoded===input)',
      'The decoder concatenated validated scalar reconstructions from expanded IDs. Empty input reconstructs the empty string; EOS contributes no text.',
      { originalUnits: input.length, decodedUnits: decoded.decoded.length, decodedByteCount: decoded.bytes.length }, { tokenCount: ids.length, equal });
    return textResult({ utf16Units: input.length, scalarCount: encoded.codePoints.length, byteCount: encoded.bytes.length, tokenCount: ids.length, eos, EOS }, trace, [
      ...integerTensor('CodePoints', 'Scalars', encoded.codePoints, 'Validated Unicode scalars in source order.'),
      ...integerTensor('UTF16Offsets', 'Scalars', encoded.offsets, 'Zero-based source UTF-16 offset for each scalar.'),
      ...integerTensor('Bytes', 'Bytes', encoded.bytes, 'Manual UTF-8 encoding in source byte order.'),
      ...integerTensor('TokenIDs', 'Tokens', ids, 'Declared byte IDs, with explicit optional EOS tail.'),
      ...integerTensor('DecodedBytes', 'Bytes', decoded.bytes, 'Actual ID expansions passed into the strict UTF-8 decoder.'),
    ], { input, decoded: decoded.decoded, byteLabels: byteLabels(ids), byteExpansions: byteExpansions(ids) });
  } catch (error) { return unavailable(error); }
}
