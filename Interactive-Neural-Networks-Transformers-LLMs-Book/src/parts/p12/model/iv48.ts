import { unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { integerTensor, textResult, type TextResult, type TextState } from '../../p09/model/text';
import { TINY_NUMERIC_DEFAULTS, tinyState, tinyTrace } from '../../p10/model/tiny';
import { generationPrompt } from '../../p11/model/generation';
import { appendCached, compareValues, emptyCache, scopedForward, type CachedAppend } from './cache';

export const DEFAULT_IV48 = Object.freeze({ text: 'aba', ...TINY_NUMERIC_DEFAULTS });
export function deriveIV48(state: TextState): TextResult {
  try {
    const { text, numeric } = tinyState(state), prompt = generationPrompt(text, numeric.merges), trace = tinyTrace(), N = prompt.ids.length, V = 3 + numeric.merges;
    trace.add('setup', 'Validate every raw field before interpreting text; start with empty cache metadata', 'N=actual BPE token count1..3; active V=3+merges; fixed corpus abab; EOS off',
      'All26 numeric fields validate before Unicode/domain checks. The app accepts no raw K/V. Each cache row is constructed internally at its absolute position; the final reference is one genuine full-prefix call.',
      numeric, { utf16Units: text.length, byteBound: 6, tokenBound: 3, observedTokens: N, classCount: V, initialCacheEntries: 0 });
    for (const step of prompt.result.steps) trace.add(`tokenizer_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    const tensors: TensorRecord[] = prompt.result.tensors.map(record => ({ ...record, id: `tokenizer_${record.id}`, provenance: `Actual prompt BPE once, fixed corpus abab and EOS off. ${record.provenance}` }));
    let cache = emptyCache(numeric), cachedScoreCells = 0, retainedExact = 1;
    const growth: CachedAppend[] = [], queryRows: number[] = [], keyCounts: number[] = [], copies: number[] = [];
    for (let t = 0; t < N; t++) {
      const saved = appendCached(numeric, prompt.ids.slice(0, t), cache, prompt.ids[t], trace, `growth${t}`);
      growth.push(saved); tensors.push(...saved.tensors); cache = saved.cache; cachedScoreCells += cache.ids.length;
      const exact = saved.before.keys.every((value, i) => value === cache.keys[i]) && saved.before.values.every((value, i) => value === cache.values[i]) ? 1 : 0;
      retainedExact = retainedExact && exact ? 1 : 0; queryRows.push(1); keyCounts.push(cache.ids.length); copies.push(exact);
      trace.add(`growth_count_${t}`, `Count actual query work after observed token ${t}`, 'newQueryRows=1; runningQueryRows=previous+1; keyCount=t+1; runningScoreCells=previous+keyCount',
        'One append computes one new neural row. Prior K/V is copied, not reprojected. These are toy operation counts, never timings.',
        { t, previousQueryRows: t, previousScoreCells: cachedScoreCells - cache.ids.length, newQueryRows: 1, keyCount: cache.ids.length },
        { cachedQueryRows: t + 1, cachedScoreCells, cacheEntries: cache.ids.length, retainedExact: exact });
    }
    const reference = scopedForward(numeric, prompt.ids, trace, 'reference'); tensors.push(...reference.tensors);
    const full = (id: string) => reference.forward.tensors.find(record => record.id === id)!.values as number[];
    const fromGrowth = (id: string) => growth.flatMap((saved, t) => saved.tensors.find(record => record.id === `growth${t}_${id}`)!.values as number[]);
    const comparisons: Record<string, number> = {};
    for (const [name, left, right, width, feature] of [
      ['K', cache.keys, full('RotatedKHeads'), 2, 'Dk'], ['V', cache.values, full('ProjectionVHeads'), 2, 'Dv'],
      ['Attention', fromGrowth('AttentionOHeads'), full('AttentionOHeads'), 2, 'Dv'], ['Y', fromGrowth('Y'), full('Y'), 2, 'D'],
      ['Logits', fromGrowth('Logits'), full('Logits'), V, 'Class'], ['P', growth.flatMap(saved => saved.distribution.probabilities), full('P'), V, 'Class'],
    ] as const) comparisons[`${name}MaxError`] = compareValues(name, left, right, [N, width], ['Position', feature], trace, tensors);
    tensors.push(...integerTensor('ObservedIDs', 'Position', prompt.ids, 'Actual EOS-off observed BPE IDs, never sampled or retokenized.'),
      ...integerTensor('GrowthQueryRows', 'Append', queryRows, 'Actual new query-row count for each genuine append.'),
      ...integerTensor('GrowthKeyCounts', 'Append', keyCounts, 'Actual available cached keys for each append.'),
      ...integerTensor('GrowthRetainedExact', 'Append', copies, 'Computed same-implementation prior K/V equality flags; not a cross-library assertion.'));
    trace.add('finish', 'Report true cache growth and one complete reference', 'cachedQueryRows=N; referenceQueryRows=N; actualHarnessRows=2*N',
      'Causality lets each new cached row be compared with its corresponding row of the single final full-prefix call. Every error is computed from actual saved operands.',
      { observedTokens: N, cachedQueryRows: growth.length, referenceQueryRows: reference.forward.T, cachedScoreCells, referenceScoreCells: N * N },
      { cacheEntries: cache.ids.length, actualHarnessRows: growth.length + reference.forward.T, retainedExact, ...comparisons });
    const tokenizerSummaryNames = ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'];
    return snapshot(textResult({
      observedTokens: N, cacheEntries: cache.ids.length, cachedQueryRows: growth.length, YMaxError: comparisons.YMaxError,
      cachedScoreCells, referenceQueryRows: reference.forward.T, referenceScoreCells: N * N, actualHarnessRows: growth.length + reference.forward.T,
      retainedExact, KMaxError: comparisons.KMaxError, VMaxError: comparisons.VMaxError, AttentionMaxError: comparisons.AttentionMaxError,
      LogitsMaxError: comparisons.LogitsMaxError, PMaxError: comparisons.PMaxError,
      classCount: V, actualMerges: numeric.merges, B: 1, D: 2, H: 1, Dk: 2, Dv: 2, hiddenWidth: 3, byteBound: 6,
      lastNextRow: growth[N - 1].distribution.nextRow, lastNextID: growth[N - 1].distribution.nextID, lastNextProbability: growth[N - 1].distribution.nextProbability,
      ...Object.fromEntries(tokenizerSummaryNames.map(key => [`tokenizer_${key}`, prompt.result.outputs[key]])),
    }, trace, tensors, {
      input: text, decoded: prompt.result.texts.decoded, cacheRevision: cache.revision,
      cacheTrust: 'External helper callers must supply coherent K/V. Finite metadata, freezing and structural checks do not certify arbitrary supplied payloads. The app constructs every cache internally.',
      modelIdentityPolicy: 'All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This is a conservative reuse policy, not the minimal mathematical K/V dependency.',
      positionPolicy: 'Each cache entry stores absolute position j; each append has local query0 at absolute agreed prefix length N. Q/K rotate once; V never rotates.',
      modelVocabulary: ['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256 (merges>=1)', '4: abab / ID257 (merges=2)'],
      ...Object.fromEntries(Object.entries(prompt.result.texts).map(([key, value]) => [`tokenizer_${key}`, value])),
    }));
  } catch (error) { return snapshot(unavailable(error)); }
}
