import { unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decodeBPEIDs } from '../../p09/model/bpe';
import { EOS, integerTensor, textResult, textTrace, type TextResult, type TextState } from '../../p09/model/text';
import { tinyTrace } from '../../p10/model/tiny';
import { INFERENCE_DEFAULTS, inferencePrompt, inferenceState } from '../../p11/model/inference';
import { appendCached, compareValues, prefillCache, scopedForward } from './cache';

export const DEFAULT_IV49 = INFERENCE_DEFAULTS;
export function deriveIV49(state: TextState): TextResult {
  try {
    const { text, numeric, nextID } = inferenceState(state), prompt = inferencePrompt(text, numeric.merges), trace = tinyTrace();
    const N = prompt.ids.length, V = 3 + numeric.merges, stoppedEOS = nextID === EOS ? 1 : 0, resultIDs = [...prompt.ids, nextID];
    trace.add('setup', 'Validate all raw fields before text semantics; tokenize exactly once', 'N=actual prompt tokens1..2; nextID is external observed input; active V=3+merges',
      'All numeric parameters and nextID validate before Unicode/domain interpretation, even when nextID is EOS. Both real comparison paths share one actual full-prefill call.',
      { ...numeric, nextID }, { utf16Units: text.length, byteBound: 6, tokenBound: 2, promptTokens: N, classCount: V });
    for (const step of prompt.result.steps) trace.add(`tokenizer_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    const tensors: TensorRecord[] = prompt.result.tensors.map(record => ({ ...record, id: `tokenizer_${record.id}`, provenance: `Actual prompt BPE once, fixed corpus abab and EOS off. ${record.provenance}` }));
    const prefill = prefillCache(numeric, prompt.ids, trace, 'prefill'); tensors.push(...prefill.tensors);
    const before = prefill.forward.rows[N - 1], comparisons: Record<string, number> = {}, predictions: Record<string, number> = {};
    const decodeExecuted = stoppedEOS ? 0 : 1, cachedNewQueryRows = decodeExecuted, fullNewQueryRows = stoppedEOS ? 0 : N + 1;
    const cachedScoreCells = stoppedEOS ? 0 : N + 1, fullScoreCells = stoppedEOS ? 0 : (N + 1) * (N + 1);
    let cacheEntries = prefill.cache.ids.length;
    trace.add('append_decision', 'Append the external ID logically and apply EOS stopping', 'ResultIDs=[PromptIDs,nextID]; nextID=512 => no append neural work',
      'The supplied nextID is not replaced by a model prediction. EOS is a logical tail marker decoded without an EOS gather, new cache row, second forward, copy comparison or phantom delta.',
      { promptTokens: N, nextID, EOS }, { logicalResultTokens: resultIDs.length, stoppedEOS, decodeExecuted, absoluteAppendPosition: N, cachedNewQueryRows, fullNewQueryRows, cachedScoreCells, fullScoreCells });
    if (!stoppedEOS) {
      const cached = appendCached(numeric, prompt.ids, prefill.cache, nextID, trace, 'cached'); tensors.push(...cached.tensors);
      const uncached = scopedForward(numeric, resultIDs, trace, 'uncached'); tensors.push(...uncached.tensors); cacheEntries = cached.cache.ids.length;
      const full = (id: string) => uncached.forward.tensors.find(record => record.id === id)!.values as number[];
      const cachedValues = (id: string) => cached.tensors.find(record => record.id === `cached_${id}`)!.values as number[];
      for (const [name, left, right, shape, axes] of [
        ['K', cached.cache.keys, full('RotatedKHeads'), [N + 1, 2], ['Position', 'Dk']],
        ['V', cached.cache.values, full('ProjectionVHeads'), [N + 1, 2], ['Position', 'Dv']],
        ['Attention', cachedValues('AttentionOHeads'), full('AttentionOHeads').slice(N * 2), [1, 2], ['Position', 'Dv']],
        ['Y', cachedValues('Y'), full('Y').slice(N * 2), [1, 2], ['Position', 'D']],
        ['Logits', cached.distribution.logits, full('Logits').slice(N * V), [1, V], ['Position', 'Class']],
        ['P', cached.distribution.probabilities, full('P').slice(N * V), [1, V], ['Position', 'Class']],
      ] as const) comparisons[`${name}MaxError`] = compareValues(name, left, right, [...shape], [...axes], trace, tensors);
      const fullLast = uncached.forward.rows[N], retainedExact = cached.before.keys.every((value, i) => value === cached.cache.keys[i]) && cached.before.values.every((value, i) => value === cached.cache.values[i]) ? 1 : 0;
      Object.assign(predictions, { cachedNextRow: cached.distribution.nextRow, cachedNextID: cached.distribution.nextID, cachedNextProbability: cached.distribution.nextProbability,
        fullNextRow: fullLast.nextRow, fullNextID: fullLast.nextID, fullNextProbability: fullLast.nextProbability,
        predictionsEqual: cached.distribution.nextID === fullLast.nextID ? 1 : 0, retainedExact });
      trace.add('prediction_comparison', 'Compare actual computed-logit decisions and retained copies', 'predictionsEqual=(cachedNextID===fullNextID); exact ties use lowest compact index in each real path',
        'Agreement of IDs alone does not establish numerical equivalence. Six complete operand/error families are retained separately; same-implementation copied K/V equality is a narrower fact.',
        { cachedNextRow: cached.distribution.nextRow, cachedNextID: cached.distribution.nextID, fullNextRow: fullLast.nextRow, fullNextID: fullLast.nextID },
        { predictionsEqual: predictions.predictionsEqual, retainedExact });
    }
    const reverse = textTrace(), decoded = decodeBPEIDs(resultIDs, prompt.rules, stoppedEOS, 'result', reverse);
    for (const step of reverse.steps) trace.add(step.id, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    tensors.push(...integerTensor('PromptIDs', 'PromptPosition', prompt.ids, 'Actual EOS-off prompt BPE IDs.'),
      ...integerTensor('ResultIDs', 'LogicalPosition', resultIDs, 'Retained prompt IDs plus exactly one supplied ID; terminal EOS is logical only.'),
      ...integerTensor('ResultBytes', 'Bytes', decoded.bytes, 'Actual strict reverse-decoder expansions with the same learned rules; EOS emits no bytes.'));
    const actualHarnessRows = N + cachedNewQueryRows + fullNewQueryRows;
    trace.add('finish', 'Count actual harness work and distinguish overlapping cold logical paths', 'harness=N+cachedNewQueryRows+fullNewQueryRows; coldCached=N+cachedNewQueryRows; coldFull=N+fullNewQueryRows',
      'The prefill is shared once. Do not add the two cold logical path totals as actual work. Counts concern this one-layer toy, with no latency, training-quality or universal speedup claim.',
      { promptTokens: N, cachedNewQueryRows, fullNewQueryRows, prefillScoreCells: N * N, cachedScoreCells, fullScoreCells },
      { actualHarnessRows, cacheEntries, resultByteCount: decoded.bytes.length, coldCachedRows: N + cachedNewQueryRows, coldFullRows: N + fullNewQueryRows });
    const tokenizerSummaryNames = ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'];
    return snapshot(textResult({
      promptTokens: N, cacheEntries, cachedNewQueryRows, comparisonAvailable: decodeExecuted,
      stoppedEOS, decodeExecuted, nextID, logicalResultTokens: resultIDs.length, absoluteAppendPosition: N,
      prefillQueryRows: N, fullNewQueryRows, actualHarnessRows, coldCachedRows: N + cachedNewQueryRows, coldFullRows: N + fullNewQueryRows,
      prefillScoreCells: N * N, cachedScoreCells, fullScoreCells, actualHarnessScoreCells: N * N + cachedScoreCells + fullScoreCells,
      classCount: V, actualMerges: numeric.merges, B: 1, D: 2, H: 1, Dk: 2, Dv: 2, hiddenWidth: 3, byteBound: 6,
      prefillNextRow: before.nextRow, prefillNextID: before.nextID, prefillNextProbability: before.nextProbability,
      ...predictions, ...comparisons, resultByteCount: decoded.bytes.length,
      ...Object.fromEntries(tokenizerSummaryNames.map(key => [`tokenizer_${key}`, prompt.result.outputs[key]])),
    }, trace, tensors, {
      input: text, decoded: decoded.decoded, nextIDSource: 'External observed input; not asserted to be a model-generated selection. A generator can later feed its selected public ID into the same append primitive.',
      stopPolicy: 'EOS512 is appended logically then strict reverse-decoded; no new neural row, full append call, cache entry or comparison is computed.',
      cacheRevision: prefill.cache.revision,
      cacheTrust: 'External helper callers must supply coherent K/V. Finite metadata, freezing and structural checks do not certify arbitrary supplied payloads. The app constructs every cache internally.',
      modelIdentityPolicy: 'All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This conservative policy exceeds the minimal K/V dependency.',
      comparisonPolicy: 'One shared real prefill, one genuine cached new query and one separate full-prefix append call. Inspection selects saved paths only. Compare all six error families as well as actual computed-logit decisions.',
      modelVocabulary: ['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256 (merges>=1)', '4: abab / ID257 (merges=2)'],
      ...Object.fromEntries(Object.entries(prompt.result.texts).map(([key, value]) => [`tokenizer_${key}`, value])),
    }));
  } catch (error) { return snapshot(unavailable(error)); }
}
