import { NumericalFault, unavailable } from '../../../platform/numerics';
import { BYTE_BOUND, CHARACTER_BASE, EOS, integerTensor, textResult, textState, textTrace, type TextResult, type TextState } from './text';
import { SUBWORDS, appendEOS, byteExpansions, byteLabels, decodeByteIDs, decodeCharacterIDs, decodeSubwordIDs, greedyIDs, utf8Encode } from './unicode';

export const DEFAULT_IV38 = Object.freeze({ text: 'lower low', vocabLimit: 8, eos: 0 });
export function deriveIV38(state: TextState): TextResult {
  try {
    const s = textState(state, DEFAULT_IV38), input = s.text as string, limit = s.vocabLimit as number, eos = s.eos as number;
    const encodingTrace = textTrace(), encoded = utf8Encode(input, 'source', encodingTrace), trace = textTrace();
    trace.add('setup', 'Declare three independent token vocabularies', 'characterID=1024+cp; byteID=byte; active subwords=first vocabLimit entries',
      'Every stream preserves the same exact input. The fixed dictionary is not trained, and character means scalar, not grapheme. All controls are validated before any text semantics.',
      { vocabLimit: limit, eos }, { utf16Units: input.length, scalarCount: encoded.codePoints.length, byteBound: BYTE_BOUND, characterBase: CHARACTER_BASE, EOS });
    trace.steps.push(...encodingTrace.steps);
    const characterIDs: number[] = [], byteIDs: number[] = [];
    encoded.codePoints.forEach((codePoint, index) => {
      const id = CHARACTER_BASE + codePoint; characterIDs.push(id);
      trace.add(`char_token_${index}`, `Character scalar ${index} gets an algorithmic ID`, 'id=1024+codePoint',
        'This invertible namespace has holes for surrogate code points and does not allocate a dense embedding table.', { index, codePoint, utf16Offset: encoded.offsets[index] }, { id });
    });
    appendEOS(characterIDs, eos, 'char', trace);
    encoded.bytes.forEach((byte, index) => {
      byteIDs.push(byte);
      trace.add(`byte_token_${index}`, `Byte ${index} gets its declared ID`, 'id=byte', 'One Unicode scalar may contribute several byte tokens; every byte is retained.', { index, byte }, { id: byte });
    });
    appendEOS(byteIDs, eos, 'byte', trace);
    const subwordIDs = greedyIDs(encoded.bytes, limit, trace); appendEOS(subwordIDs, eos, 'subword', trace);
    const characterDecoded = decodeCharacterIDs(characterIDs, eos, 'char', trace);
    const byteDecoded = decodeByteIDs(byteIDs, eos, 'byte', trace);
    const subwordDecoded = decodeSubwordIDs(subwordIDs, eos, limit, 'subword', trace);
    const characterEqual = characterDecoded === input ? 1 : 0, byteEqual = byteDecoded.decoded === input ? 1 : 0, subwordEqual = subwordDecoded.decoded === input ? 1 : 0;
    if (!(characterEqual && byteEqual && subwordEqual)) throw new NumericalFault('INVALID_INPUT', 'An actual token stream did not reconstruct the original text.');
    trace.add('roundtrip', 'Compare all three actual reconstructions', 'eachEqual=(actualDecoded===input)',
      'Three decoders independently reconstruct text from actual IDs. Token counts include explicit EOS; source byte and scalar counts do not.',
      { originalUnits: input.length, characterDecodedUnits: characterDecoded.length, byteDecodedUnits: byteDecoded.decoded.length, subwordDecodedUnits: subwordDecoded.decoded.length },
      { characterTokens: characterIDs.length, byteTokens: byteIDs.length, subwordTokens: subwordIDs.length, characterEqual, byteEqual, subwordEqual });
    const characterLabels = encoded.codePoints.map((cp, i) => `${JSON.stringify(input.slice(encoded.offsets[i], encoded.offsets[i] + encoded.widths[i]))} U+${cp.toString(16).toUpperCase().padStart(4, '0')}`);
    const characterExpansions = encoded.codePoints.map((_, i) => JSON.stringify(encoded.bytes.slice(encoded.byteOffsets[i], encoded.byteOffsets[i] + encoded.byteWidths[i])));
    if (eos === 1) { characterLabels.push('EOS (explicit control)'); characterExpansions.push('[]'); }
    return textResult({ byteCount: encoded.bytes.length, characterTokens: characterIDs.length, byteTokens: byteIDs.length, subwordTokens: subwordIDs.length,
      scalarCount: encoded.codePoints.length, utf16Units: input.length, activeSubwordEntries: limit, characterVocabularyItems: 1112065, byteVocabularyItems: 257, subwordVocabularyItems: 257 + limit, eos, EOS }, trace, [
      ...integerTensor('CodePoints', 'Scalars', encoded.codePoints, 'Validated source scalars, not grapheme clusters.'),
      ...integerTensor('Bytes', 'Bytes', encoded.bytes, 'Manual UTF-8 encoding shared by the byte and greedy encoders.'),
      ...integerTensor('CharacterIDs', 'CharacterTokens', characterIDs, '1024 plus each scalar, followed by explicit optional EOS.'),
      ...integerTensor('ByteIDs', 'ByteTokens', byteIDs, 'Byte-valued IDs, followed by explicit optional EOS.'),
      ...integerTensor('SubwordIDs', 'SubwordTokens', subwordIDs, 'Actual longest-match decisions with byte fallback and explicit optional EOS.'),
      ...SUBWORDS.slice(0, limit).flatMap(entry => integerTensor(`Vocab${entry.id}Bytes`, 'PieceBytes', [...entry.bytes], 'Fixed authored dictionary entry; no learned parameters.')),
    ], { input, characterDecoded, byteDecoded: byteDecoded.decoded, subwordDecoded: subwordDecoded.decoded,
      characterLabels, characterExpansions, byteLabels: byteLabels(byteIDs), byteExpansions: byteExpansions(byteIDs),
      subwordLabels: subwordIDs.map(id => id === EOS ? 'EOS (explicit control)' : id <= 255 ? `byte ${id}` : JSON.stringify(SUBWORDS.find(entry => entry.id === id)!.label)),
      subwordExpansions: subwordIDs.map(id => JSON.stringify(id === EOS ? [] : id <= 255 ? [id] : SUBWORDS.find(entry => entry.id === id)!.bytes)),
      vocabularyLabels: SUBWORDS.slice(0, limit).map(entry => JSON.stringify(entry.label)),
    });
  } catch (error) { return unavailable(error); }
}
