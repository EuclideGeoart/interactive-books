import { finite, NumericalFault, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { EOS, integerTensor, textResult, textTrace, type TextResult, type TextState } from '../../p09/model/text';
import { BPE_BYTE_BOUND, MERGE_BASE, MERGE_BOUND, decodeBPEIDs, encodeBPE, encodeBounded, trainBPE, type BPERule } from '../../p09/model/bpe';
import { ALL_IDS, TINY_NUMERIC_DEFAULTS, forwardTiny, tinyState, tinyTrace } from './tiny';

export const DEFAULT_IV43 = Object.freeze({ text: 'ab', ...TINY_NUMERIC_DEFAULTS });

function tokenize(text: string, merges: number) {
  if (text.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'text: more than 6 UTF-16 units exceeds the 6-byte model input bound.');
  const encodingTrace = textTrace(), corpusText = 'abab';
  const corpus = encodeBounded(corpusText, 'corpus', 'corpus', encodingTrace), source = encodeBounded(text, 'text', 'source', encodingTrace);
  if (source.bytes.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'text: the actual UTF-8 encoding exceeds 6 bytes.');
  if (source.bytes.some(byte => byte !== 97 && byte !== 98)) throw new NumericalFault('UNAVAILABLE', 'This toy model supports only raw a and b letters; no normalization, unknown token or truncation is applied.');
  if (text.length === 0) throw new NumericalFault('UNAVAILABLE', 'Empty text has no observed first token and no conditional target.');
  const trace = textTrace();
  trace.add('setup', 'Declare learned byte-pair encoding and both exact inputs', 'byte IDs=0..255; learned ID=256+rank; EOS=512; each text field<=24 UTF-8 bytes',
    'Validate every raw field before corpus then target Unicode semantics. Train on the corpus byte stream including spaces; encode the separate target using learned ranks. No normalization, word splitting, inferred EOS or pretrained vocabulary is used.',
    { requestedMerges: merges, eos: 1 }, { corpusUnits: corpusText.length, corpusScalars: corpus.codePoints.length, utf16Units: text.length, scalarCount: source.codePoints.length, byteBound: BPE_BYTE_BOUND, mergeBase: MERGE_BASE, mergeBound: MERGE_BOUND, EOS });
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
  const trained = trainBPE(corpus.bytes, merges, trace, tensors), ids = encodeBPE(source.bytes, trained.rules, 1, trace, tensors);
  const corpusDecoded = decodeBPEIDs(trained.ids, trained.rules, 0, 'corpus', trace), targetDecoded = decodeBPEIDs(ids, trained.rules, 1, 'target', trace);
  const corpusEqual = corpusDecoded.decoded === corpusText ? 1 : 0, equal = targetDecoded.decoded === text ? 1 : 0;
  if (!(corpusEqual && equal)) throw new NumericalFault('INVALID_INPUT', 'Actual BPE reconstructions did not equal both original strings.');
  trace.add('roundtrip', 'Compare both actual strict reconstructions with the original strings', 'corpusEqual=(corpusDecoded===corpus); equal=(targetDecoded===text)',
    'Expand real corpus and target IDs separately, concatenate real bytes, strictly reconstruct Unicode scalars, and only then compare strings. Empty content reconstructs the empty string; optional target EOS emits no bytes.',
    { corpusOriginalUnits: corpusText.length, corpusDecodedUnits: corpusDecoded.decoded.length, corpusDecodedByteCount: corpusDecoded.bytes.length, originalUnits: text.length, decodedUnits: targetDecoded.decoded.length, decodedByteCount: targetDecoded.bytes.length },
    { corpusTokens: trained.ids.length, tokenCount: ids.length, corpusEqual, equal });
  tensors.push(
    ...integerTensor('CorpusDecodedBytes', 'Bytes', corpusDecoded.bytes, 'Actual final corpus ID expansions passed to strict UTF-8 decoding.'),
    ...integerTensor('TargetDecodedBytes', 'Bytes', targetDecoded.bytes, 'Actual final target ID expansions passed to strict UTF-8 decoding.'),
  );
  const expansion = (id: number): number[] => id === EOS ? [] : id <= 255 ? [id] : [...trained.rules.find(rule => rule.id === id)!.bytes];
  const labels = (tokenIDs: number[]): string[] => tokenIDs.map(id => id === EOS ? 'ID 512: EOS (explicit control), bytes []' : `ID ${id}, bytes ${JSON.stringify(expansion(id))}`);
  const expansions = (tokenIDs: number[]): string[] => tokenIDs.map(id => JSON.stringify(expansion(id)));
  const ruleLabel = (rule: BPERule): string => `ID ${rule.id}, bytes ${JSON.stringify(rule.bytes)}`;
  const result = textResult({ corpusBytes: corpus.bytes.length, byteCount: source.bytes.length, actualMerges: trained.rules.length, tokenCount: ids.length, requestedMerges: merges, corpusTokens: trained.ids.length, eos: 1, byteBound: BPE_BYTE_BOUND, vocabularyItems: 256 + trained.rules.length + 1, corpusEqual, equal }, trace, tensors, {
    corpus: corpusText, input: text, corpusDecoded: corpusDecoded.decoded, decoded: targetDecoded.decoded,
    corpusLabels: labels(trained.ids), corpusExpansions: expansions(trained.ids), targetLabels: labels(ids), targetExpansions: expansions(ids),
    ruleLabels: trained.rules.map(ruleLabel), ruleExpansions: trained.rules.map(rule => JSON.stringify(rule.bytes)),
    trainingStop: merges === 0 ? 'Zero merges requested: no training round or pair selection occurs.' : trained.rules.length < merges ? 'Stopped early: fewer than two current training tokens remain.' : 'Requested merge budget completed.',
  });
  return { ids, result };
}

export function deriveIV43(state: TextState): TextResult {
  try {
    const { text, numeric } = tinyState(state), tokenized = tokenize(text, numeric.merges), trace = tinyTrace();
    const sequence = tokenized.ids, inputIDs = sequence.slice(0, -1), targetIDs = sequence.slice(1), T = inputIDs.length;
    if (T > 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual BPE sequence exceeds 3 observed input positions; change text or merges explicitly.');
    trace.add('setup', 'Validate all raw fields before interpreting the text', 'text<=6 UTF-8 bytes; fixed corpus=abab; eos=1; inputs=sequence[:-1]; targets=sequence[1:]',
      'The first encoded piece is given. Every continuation through EOS is scored; no first-piece probability, cropping or learning update is invented.',
      numeric, { utf16Units: text.length, byteBound: 6, eos: 1, corpusUnits: 4 });
    for (const step of tokenized.result.steps) trace.add(`tokenizer_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    const V = 3 + numeric.merges, classIDs = ALL_IDS.slice(0, V);
    trace.add('class_map', 'Map tokenizer IDs to the active compact model classes', 'V=3+actualMerges; classIDs=prefix([97,98,512,256,257],V)',
      'The tokenizer has 257+merges vocabulary items; this restricted model has only 3+merges active classes. Public IDs never allocate a 513-row tensor.',
      { actualMerges: tokenized.result.outputs.actualMerges, vocabularyItems: tokenized.result.outputs.vocabularyItems },
      { classCount: V, ...Object.fromEntries(classIDs.map((id, c) => [`id${c}`, id])) });
    const forward = forwardTiny(numeric, inputIDs, trace), targetRows: number[] = [], gaps: number[] = [], nlls: number[] = [], targetLogits: number[] = [], targetProbabilities: number[] = [];
    for (let t = 0; t < T; t++) {
      const targetID = targetIDs[t], targetRow = classIDs.indexOf(targetID);
      if (targetRow < 0) throw new NumericalFault('INVALID_INPUT', 'Every shifted target must be an active model class.');
      targetRows.push(targetRow);
      trace.add(`target_lookup_${t}`, `Map shifted target at position ${t}`, 'targetRow=compactRow(sequence[t+1])',
        'Teacher forcing keeps the observed input and its next target distinct. EOS is the final target and contributes one loss.', { t, targetID, V }, { targetRow });
      const row = forward.rows[t], targetLogit = row.logits[targetRow], probability = row.probabilities[targetRow];
      const gap = finite(row.max - targetLogit, 'target gap'), nll = finite(gap + row.logS, 'target NLL');
      gaps.push(gap); nlls.push(nll); targetLogits.push(targetLogit); targetProbabilities.push(probability);
      trace.add(`loss_${t}`, `Score observed continuation at position ${t}`, 'gap=max-targetLogit; nll=gap+logS',
        'Use the saved stable operands, never -log of a printed probability or subtraction of a rounded LSE. Every target has weight1.',
        { t, targetID, targetRow, max: row.max, targetLogit, logS: row.logS, probability }, { gap, nll });
    }
    let lossSum = 0;
    for (let t = 0; t < T; t++) {
      const previousLossSum = lossSum; lossSum = finite(previousLossSum + nlls[t], 'loss sum');
      trace.add(`reduce_${t}`, `Accumulate target loss ${t}`, 'lossSum=previousLossSum+nll',
        'Accumulate the actual shifted target losses in ascending position order, including the final EOS target.', { t, previousLossSum, nll: nlls[t] }, { lossSum });
    }
    const meanNLL = finite(lossSum / T, 'mean NLL'), perplexity = finite(Math.exp(meanNLL), 'perplexity');
    trace.add('reduction', 'Mean conditional objective and perplexity', 'validCount=T; meanNLL=lossSum/T; perplexity=exp(meanNLL)',
      'Perplexity measures these tokenizer-specific continuation targets given the first piece. Comparing tokenizers changes the prediction units and conditioning event.',
      { T, lossSum }, { validCount: T, lossSum, meanNLL, perplexity });
    const dLogits: number[] = [], dU = Array(10).fill(0) as number[], db = Array(5).fill(0) as number[];
    for (let t = 0; t < T; t++) for (let c = 0; c < V; c++) {
      const probability = forward.rows[t].probabilities[c], indicator = targetRows[t] === c ? 1 : 0;
      const difference = finite(probability - indicator, 'probability minus target'), gradient = finite(difference / T, 'mean logit derivative'); dLogits.push(gradient);
      trace.add(`gradient_${t}_${c}`, `Mean-loss derivative of logit [${t},${c}]`, 'indicator=(c=targetRow)?1:0; difference=P-indicator; gradient=difference/T',
        'This analytic sensitivity includes the actual mean-loss denominator. It is not an independent gradient check or a parameter update.',
        { t, c, targetRow: targetRows[t], probability, T }, { indicator, difference, gradient });
    }
    const y = forward.tensors.find(record => record.id === 'Y')!.values as number[];
    for (let d = 0; d < 2; d++) for (let c = 0; c < V; c++) {
      const inputs: Record<string, number> = { d, c }, outputs: Record<string, number> = {}; let gradient = 0;
      for (let t = 0; t < T; t++) {
        const feature = y[t * 2 + d], g = dLogits[t * V + c]; inputs[`y${t}`] = feature; inputs[`g${t}`] = g;
        const product = finite(feature * g, 'readout gradient product'); gradient = finite(gradient + product, 'readout gradient sum');
        outputs[`product${t}`] = product; outputs[`running${t}`] = gradient;
      }
      outputs.gradient = gradient; dU[d * 5 + c] = gradient;
      trace.add(`readout_gradient_${d}_${c}`, `Readout weight derivative U[${d},${c}]`, 'product_t=Y[t,d]*dLogits[t,c]; running starts at 0; gradient=sum_t product_t',
        'Decoder features are held fixed. Sum actual products immediately in ascending position order; no embedding or block derivative is claimed.', inputs, outputs);
    }
    for (let c = 0; c < V; c++) {
      const inputs: Record<string, number> = { c }, outputs: Record<string, number> = {}; let gradient = 0;
      for (let t = 0; t < T; t++) { const g = dLogits[t * V + c]; inputs[`g${t}`] = g; gradient = finite(gradient + g, 'bias gradient sum'); outputs[`running${t}`] = gradient; }
      outputs.gradient = gradient; db[c] = gradient;
      trace.add(`bias_gradient_${c}`, `Readout bias derivative b[${c}]`, 'running starts at 0; gradient=sum_t dLogits[t,c]',
        'Each active bias contributes directly to its class logit at every scored position. Inactive raw columns have structural zero dependency.', inputs, outputs);
    }
    trace.add('finish', 'Keep the objective and conditional readout derivatives together', 'objective=mean shifted NLL; derivatives=dLogits,dU,db with decoder features fixed',
      'All parameters are hand-set and untrained. No optimizer, full Transformer gradient or claim of language learning is present.',
      { contextLength: T, classCount: V }, { validCount: T, lossSum, meanNLL, perplexity });
    const tensors = [
      ...tokenized.result.tensors.map(record => ({ ...record, id: `Tokenizer${record.id}` })),
      ...forward.tensors,
      ...integerTensor('SequenceIDs', 'Sequence', sequence, 'Actual ranked BPE result with one final EOS; the first piece is given.'),
      ...integerTensor('TargetIDs', 'Position', targetIDs, 'sequence[1:]; final EOS included exactly once as a scored continuation.'),
      ...integerTensor('TargetRows', 'Position', targetRows, 'Active compact class of each observed shifted target.'),
      tensor('TargetLogits', [T], ['Position'], targetLogits, 'Actual class logit gathered after computing the entire causal distribution.'),
      tensor('TargetProbability', [T], ['Position'], targetProbabilities, 'Actual target class probability; never rounded before loss computation.'),
      tensor('TargetGap', [T], ['Position'], gaps, 'Saved max-targetLogit used in the factored NLL.'),
      tensor('NLL', [T], ['Position'], nlls, 'TargetGap+LogS for every shifted target, including EOS.'),
      tensor('dLogits', [T, V], ['Position', 'Class'], dLogits, '(P-oneHot(target))/T for the actual mean objective.'),
      tensor('dU', [2, 5], ['D', 'ModelRow'], dU, 'Conditional readout gradient sum_t Y[t,d]*dLogits[t,c]; inactive raw class columns have structural zero dependency.'),
      tensor('db', [5], ['ModelRow'], db, 'Conditional readout bias gradient sum_t dLogits[t,c]; inactive raw biases have structural zero dependency.'),
    ];
    const last = forward.rows[T - 1], tokenizerSummaryNames = ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'];
    return snapshot(textResult({ validCount: T, lossSum, meanNLL, perplexity, classCount: V, actualMerges: numeric.merges, contextLength: T,
      B: 1, D: 2, H: 1, Dk: 2, Dv: 2, hiddenWidth: 3, byteBound: 6, nextRow: last.nextRow, nextID: last.nextID, nextProbability: last.nextProbability,
      ...Object.fromEntries(tokenizerSummaryNames.map(key => [`tokenizer_${key}`, tokenized.result.outputs[key]])),
    }, trace, tensors, {
      input: text, decoded: tokenized.result.texts.decoded,
      objective: 'Conditional continuation through EOS given the first encoded piece; no probability for that first piece.',
      gradientScope: 'Analytic readout U/bias derivatives with decoder features fixed; no embedding/full-block gradient, optimizer update or training.',
      modelVocabulary: ['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256', '4: abab / ID257'],
      ...Object.fromEntries(Object.entries(tokenized.result.texts).map(([key, value]) => [`tokenizer_${key}`, value])),
    }));
  } catch (error) { return snapshot(unavailable(error)); }
}
