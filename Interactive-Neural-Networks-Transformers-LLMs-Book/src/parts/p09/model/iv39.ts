import { NumericalFault, unavailable, type TensorRecord } from '../../../platform/numerics';
import { EOS, integerTensor, textResult, textTrace, type DefinedTextResult, type TextResult, type TextState } from './text';
import { BPE_BYTE_BOUND, MERGE_BASE, MERGE_BOUND, bpeState, decodeBPEIDs, encodeBPE, encodeBounded, trainBPE, type BPERule } from './bpe';

export const DEFAULT_IV39 = Object.freeze({ corpus: 'abab', text: 'ababab', merges: 2, eos: 0 });
export function evaluateIV39(state: TextState): DefinedTextResult {
  const s = bpeState(state), encodingTrace = textTrace();
  const corpus = encodeBounded(s.corpus, 'corpus', 'corpus', encodingTrace);
  const source = encodeBounded(s.text, 'text', 'source', encodingTrace), trace = textTrace();
  trace.add('setup', 'Declare learned byte-pair encoding and both exact inputs', 'byte IDs=0..255; learned ID=256+rank; EOS=512; each text field<=24 UTF-8 bytes',
    'Validate every raw field before corpus then target Unicode semantics. Train on the corpus byte stream including spaces; encode the separate target using learned ranks. No normalization, word splitting, inferred EOS or pretrained vocabulary is used.',
    { requestedMerges: s.merges, eos: s.eos }, { corpusUnits: s.corpus.length, corpusScalars: corpus.codePoints.length, utf16Units: s.text.length, scalarCount: source.codePoints.length, byteBound: BPE_BYTE_BOUND, mergeBase: MERGE_BASE, mergeBound: MERGE_BOUND, EOS });
  trace.steps.push(...encodingTrace.steps);
  const tensors: TensorRecord[] = [];
  for (const [stem, encoded] of [['Corpus', corpus], ['Source', source]] as const) tensors.push(
    ...integerTensor(`${stem}CodePoints`, 'Scalars', encoded.codePoints, 'Validated Unicode scalars in exact input order.'),
    ...integerTensor(`${stem}UTF16Offsets`, 'Scalars', encoded.offsets, 'Zero-based UTF-16 storage offset for each scalar.'),
    ...integerTensor(`${stem}UTF16Widths`, 'Scalars', encoded.widths, 'UTF-16 storage units consumed by each scalar.'),
    ...integerTensor(`${stem}ByteOffsets`, 'Scalars', encoded.byteOffsets, 'Zero-based UTF-8 byte offset for each scalar.'),
    ...integerTensor(`${stem}ByteWidths`, 'Scalars', encoded.byteWidths, 'Actual UTF-8 bytes emitted by each scalar.'),
    ...integerTensor(`${stem}Bytes`, 'Bytes', encoded.bytes, 'Manual UTF-8 encoding in source order, preserving all data.'),
  );
  const trained = trainBPE(corpus.bytes, s.merges, trace, tensors);
  const ids = encodeBPE(source.bytes, trained.rules, s.eos, trace, tensors);
  const corpusDecoded = decodeBPEIDs(trained.ids, trained.rules, 0, 'corpus', trace);
  const targetDecoded = decodeBPEIDs(ids, trained.rules, s.eos, 'target', trace);
  const corpusEqual = corpusDecoded.decoded === s.corpus ? 1 : 0, equal = targetDecoded.decoded === s.text ? 1 : 0;
  if (!(corpusEqual && equal)) throw new NumericalFault('INVALID_INPUT', 'Actual BPE reconstructions did not equal both original strings.');
  trace.add('roundtrip', 'Compare both actual strict reconstructions with the original strings', 'corpusEqual=(corpusDecoded===corpus); equal=(targetDecoded===text)',
    'Expand real corpus and target IDs separately, concatenate real bytes, strictly reconstruct Unicode scalars, and only then compare strings. Empty content reconstructs the empty string; optional target EOS emits no bytes.',
    { corpusOriginalUnits: s.corpus.length, corpusDecodedUnits: corpusDecoded.decoded.length, corpusDecodedByteCount: corpusDecoded.bytes.length, originalUnits: s.text.length, decodedUnits: targetDecoded.decoded.length, decodedByteCount: targetDecoded.bytes.length },
    { corpusTokens: trained.ids.length, tokenCount: ids.length, corpusEqual, equal });
  tensors.push(
    ...integerTensor('CorpusDecodedBytes', 'Bytes', corpusDecoded.bytes, 'Actual final corpus ID expansions passed to strict UTF-8 decoding.'),
    ...integerTensor('TargetDecodedBytes', 'Bytes', targetDecoded.bytes, 'Actual final target ID expansions passed to strict UTF-8 decoding.'),
  );
  const expansion = (id: number): number[] => id === EOS ? [] : id <= 255 ? [id] : [...trained.rules.find(rule => rule.id === id)!.bytes];
  const labels = (tokenIDs: number[]): string[] => tokenIDs.map(id => id === EOS ? 'ID 512: EOS (explicit control), bytes []' : `ID ${id}, bytes ${JSON.stringify(expansion(id))}`);
  const expansions = (tokenIDs: number[]): string[] => tokenIDs.map(id => JSON.stringify(expansion(id)));
  const ruleLabel = (rule: BPERule): string => `ID ${rule.id}, bytes ${JSON.stringify(rule.bytes)}`;
  return textResult({ corpusBytes: corpus.bytes.length, byteCount: source.bytes.length, actualMerges: trained.rules.length, tokenCount: ids.length, requestedMerges: s.merges, corpusTokens: trained.ids.length, eos: s.eos, byteBound: BPE_BYTE_BOUND, vocabularyItems: 256 + trained.rules.length + 1, corpusEqual, equal }, trace, tensors, {
    corpus: s.corpus, input: s.text, corpusDecoded: corpusDecoded.decoded, decoded: targetDecoded.decoded,
    corpusLabels: labels(trained.ids), corpusExpansions: expansions(trained.ids), targetLabels: labels(ids), targetExpansions: expansions(ids),
    ruleLabels: trained.rules.map(ruleLabel), ruleExpansions: trained.rules.map(rule => JSON.stringify(rule.bytes)),
    trainingStop: s.merges === 0 ? 'Zero merges requested: no training round or pair selection occurs.' : trained.rules.length < s.merges ? 'Stopped early: fewer than two current training tokens remain.' : 'Requested merge budget completed.',
  });
}

export function deriveIV39(state: TextState): TextResult {
  try { return evaluateIV39(state); }
  catch (error) { return unavailable(error); }
}
