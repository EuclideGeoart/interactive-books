import { bounded, finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decodeBPEIDs, type BPERule } from '../../p09/model/bpe';
import { deriveIV39 } from '../../p09/model/iv39';
import { EOS, integerTensor, textResult, textTrace, type DefinedTextResult, type TextState } from '../../p09/model/text';
import { forwardTiny, TINY_NUMERIC_DEFAULTS, tinyParameters, tinyTrace } from '../../p10/model/tiny';
import { ownDataFields, sampleNext, samplingOptions } from './sampling';

export const GENERATION_DEFAULTS = Object.freeze({ text: 'a', ...TINY_NUMERIC_DEFAULTS, strategy: 1, temperature: 1, topK: 3, topP: 1, seed: 0, maxNew: 2 });
export function generationState(state: unknown) {
  const raw = ownDataFields(state, Object.keys(GENERATION_DEFAULTS));
  if (typeof raw.text !== 'string') throw new NumericalFault('INVALID_INPUT', 'text must be an actual string, without coercion.');
  const numeric = tinyParameters(Object.fromEntries(Object.keys(TINY_NUMERIC_DEFAULTS).map(key => [key, raw[key]])) as Record<string, number>);
  const strategy = bounded(raw.strategy as number, 0, 1, 'strategy');
  if (!Number.isInteger(strategy)) throw new NumericalFault('INVALID_INPUT', 'strategy must be 0 greedy or 1 sampling.');
  const options = samplingOptions({ temperature: raw.temperature, topK: raw.topK, topP: raw.topP, seed: raw.seed }, 3 + numeric.merges);
  const maxNew = bounded(raw.maxNew as number, 1, 2, 'maxNew');
  if (!Number.isInteger(maxNew)) throw new NumericalFault('INVALID_INPUT', 'maxNew must be an integer from 1 to 2.');
  return { text: raw.text, numeric, strategy, ...options, maxNew };
}
// The earlier inferencePrompt retains its separate two-token cap unchanged.
export function generationPrompt(text: string, merges: number): { ids: number[]; rules: BPERule[]; result: DefinedTextResult } {
  if (typeof text !== 'string') throw new NumericalFault('INVALID_INPUT', 'text must be an actual string.');
  finite(merges, 'merges');
  if (!Number.isInteger(merges) || merges < 0 || merges > 2) throw new NumericalFault('INVALID_INPUT', 'merges must be an integer from 0 to 2.');
  if (text.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'text exceeds the outer 6 UTF-16-unit guard for a 6-byte prompt.');
  const result = deriveIV39({ corpus: 'abab', text, merges, eos: 0 });
  if (result.status === 'unavailable') throw new NumericalFault(result.code, result.reason);
  const values = (id: string): number[] => (result.tensors.find(record => record.id === id)?.values ?? []) as number[];
  const bytes = values('SourceBytes');
  if (bytes.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual UTF-8 prompt exceeds 6 bytes.');
  if (bytes.some(byte => byte !== 97 && byte !== 98)) throw new NumericalFault('UNAVAILABLE', 'This toy prompt accepts raw a/b letters only, without normalization, unknown tokens or truncation.');
  if (!bytes.length) throw new NumericalFault('UNAVAILABLE', 'An empty prompt has no observed first token.');
  const ids = values('TargetIDs');
  if (ids.length > 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual BPE prompt exceeds 3 tokens; change text or merges explicitly.');
  const rules = values('RuleIDs').map((id, rank) => ({ id, left: values('RuleLeft')[rank], right: values('RuleRight')[rank], bytes: values(`Rule${id}Bytes`) }));
  return snapshot({ ids, rules, result });
}
export function generationRecord(state: TextState): DefinedTextResult {
  const s = generationState(state), prompt = generationPrompt(s.text, s.numeric.merges), trace = tinyTrace(), V = 3 + s.numeric.merges;
  trace.add('setup', 'Validate every raw field, then tokenize the prompt exactly once', 'strategy0 greedy or1 sampling; maxNew1..2; observed context<=3; fixed corpus abab, EOS off',
    'All 33 raw fields validate even in greedy mode. The real tokenizer, full-prefix forward kernel and strict reverse decoder retain their complete evidence.',
    { ...s.numeric, strategy: s.strategy, temperature: s.temperature, topK: s.topK, topP: s.topP, seed: s.seed, maxNew: s.maxNew },
    { utf16Units: s.text.length, byteBound: 6, promptTokenBound: 3, promptTokens: prompt.ids.length, classCount: V });
  for (const step of prompt.result.steps) trace.add(`tokenizer_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
  const tensors: TensorRecord[] = prompt.result.tensors.map(record => ({ ...record, id: `Tokenizer${record.id}`, provenance: `Prompt BPE with EOS off, once. ${record.provenance}` }));
  const generatedIDs: number[] = [], resultIDs = [...prompt.ids], consumedGenerated: number[] = [];
  const callLengths: number[] = [], callLastRows: number[] = [], outputPositions: number[] = [], selectedRows: number[] = [], selectedModelProbabilities: number[] = [], selectedSamplingProbabilities: number[] = [], selectedTemperatureBaseProbabilities: number[] = [], workRunning: number[] = [], scoreRunning: number[] = [];
  const callSummary: Record<string, number> = {};
  let observedIDs = [...prompt.ids], seed = s.seed, modelCalls = 0, workTokens = 0, scoreCells = 0, rngDrawCount = 0, newTokensConsumed = 0, stopCode = 0;
  for (let callIndex = 0; callIndex < s.maxNew; callIndex++) {
    if (observedIDs.length > 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'A forward call cannot process more than 3 observed tokens.');
    const prefix = `call${callIndex}`, stem = `Call${callIndex}`, saved = tinyTrace(), forward = forwardTiny(s.numeric, observedIDs, saved);
    for (const step of saved.steps) trace.add(`${prefix}_${step.id}`, `${callIndex === 0 ? 'Prefill' : 'Uncached decode'}: ${step.label}`, step.equation,
      `Actual call${callIndex}, absolute positions 0..${forward.T - 1}, no K/V reuse. Kernel explanation: ${step.explanation}`, step.inputs, step.outputs);
    tensors.push(...forward.tensors.map(record => ({ ...record, id: `${stem}${record.id}`, provenance: `Actual call${callIndex} ${callIndex === 0 ? 'prefill' : 'uncached full-prefix decode'}, absolute positions 0..${forward.T - 1}. ${record.provenance}` })));
    modelCalls++; workTokens += forward.T; scoreCells += forward.T * forward.T;
    if (callIndex > 0) { newTokensConsumed++; consumedGenerated[callIndex - 1] = 1; }
    const lastRow = forward.T - 1, last = forward.rows[lastRow], outputPosition = resultIDs.length, seedBefore = seed;
    let selectedRow = last.nextRow, selectedID = last.nextID;
    const samplingSummary: Record<string, number> = {};
    if (s.strategy === 1) {
      const sample = sampleNext(last.logits, { temperature: s.temperature, topK: s.topK, topP: s.topP, seed }, trace, `${prefix}_sample`);
      selectedRow = sample.sampledRow; selectedID = sample.sampledID;
      selectedSamplingProbabilities.push(sample.sampledProbability); selectedTemperatureBaseProbabilities.push(sample.base.probabilities[selectedRow]);
      samplingSummary[`${prefix}SelectedSamplingProbability`] = sample.sampledProbability; samplingSummary[`${prefix}SelectedTemperatureBaseProbability`] = sample.base.probabilities[selectedRow];
      seed = sample.rng.nextSeed; rngDrawCount += sample.rng.drawCount;
      samplingSummary[`${prefix}Uniform`] = sample.rng.uniform; samplingSummary[`${prefix}CandidateCount`] = sample.candidateCount; samplingSummary[`${prefix}Fallback`] = sample.fallback;
      tensors.push(...sample.tensors.map(record => ({ ...record, id: `${stem}Sample${record.id}`, provenance: `Actual call${callIndex} last-row sampling. ${record.provenance}` })));
    }
    const selectedModelProbability = last.probabilities[selectedRow];
    trace.add(`${prefix}_decision`, 'Choose from the last row of this actual observed-prefix call', 'greedy: saved strict-logit argmax, zero draws; sampling: actual sampleNext on saved last-row logits, one draw',
      'The raw model probability is gathered at the selected compact row of the actual unscaled last-row P. Sampling additionally saves the selected temperature-base and final-policy probabilities, which need not equal the raw model P.',
      { callIndex, observedLength: forward.T, lastRow, outputPosition, strategy: s.strategy, seedBefore },
      { selectedRow, selectedID, selectedModelProbability, ...(s.strategy === 1 ? { selectedTemperatureBaseProbability: selectedTemperatureBaseProbabilities[callIndex], selectedSamplingProbability: selectedSamplingProbabilities[callIndex] } : {}), seedAfter: seed, rngDrawCount, cacheUsed: 0, cacheEntries: 0 });
    resultIDs.push(selectedID); generatedIDs.push(selectedID); consumedGenerated.push(0);
    const stoppedEOS = selectedID === EOS ? 1 : 0, budgetReached = generatedIDs.length >= s.maxNew ? 1 : 0, contextExceeded = resultIDs.length > 3 ? 1 : 0;
    stopCode = stoppedEOS ? 1 : budgetReached ? 2 : contextExceeded ? 3 : 0;
    trace.add(`${prefix}_append`, 'Append one actual ID, then apply EOS → budget → context precedence', 'ResultIDs append selectedID; stopCode=EOS?1:budget?2:nextContext>3?3:0',
      'A terminal emitted ID remains a pending logical output. It has no fabricated neural row. Only a continuing non-EOS ID becomes part of the next full-prefix input; tokenization is not repeated.',
      { selectedID, EOS, outputPosition, maxNew: s.maxNew, contextLimit: 3 },
      { generatedTokens: generatedIDs.length, logicalResultTokenCount: resultIDs.length, stoppedEOS, budgetReached, contextExceeded, stopCode, continueLoop: stopCode === 0 ? 1 : 0 });
    callLengths.push(forward.T); callLastRows.push(lastRow); outputPositions.push(outputPosition); selectedRows.push(selectedRow); selectedModelProbabilities.push(selectedModelProbability); workRunning.push(workTokens); scoreRunning.push(scoreCells);
    Object.assign(callSummary, {
      [`${prefix}WorkTokens`]: forward.T, [`${prefix}ScoreCells`]: forward.T * forward.T, [`${prefix}LastRow`]: lastRow, [`${prefix}OutputPosition`]: outputPosition,
      [`${prefix}SelectedRow`]: selectedRow, [`${prefix}SelectedID`]: selectedID, [`${prefix}SelectedModelProbability`]: selectedModelProbability,
      [`${prefix}SeedBefore`]: seedBefore, [`${prefix}SeedAfter`]: seed, [`${prefix}StopCode`]: stopCode, ...samplingSummary,
    });
    if (stopCode !== 0) break;
    observedIDs = [...resultIDs];
  }
  const stoppedEOS = stopCode === 1 ? 1 : 0, stoppedBudget = stopCode === 2 ? 1 : 0, stoppedContext = stopCode === 3 ? 1 : 0;
  const reverse = textTrace(), decoded = decodeBPEIDs(resultIDs, prompt.rules, stoppedEOS, 'result', reverse);
  for (const step of reverse.steps) trace.add(step.id, step.label, step.equation, step.explanation, step.inputs, step.outputs);
  tensors.push(
    ...integerTensor('PromptIDs', 'PromptPosition', prompt.ids, 'Actual EOS-off BPE prompt, tokenized exactly once.'),
    ...integerTensor('GeneratedIDs', 'Emission', generatedIDs, 'Actual emitted public IDs in decision order, including a stopping EOS if present.'),
    ...integerTensor('ResultIDs', 'LogicalPosition', resultIDs, 'Exact prompt IDs followed by actual emissions; no retokenization.'),
    ...integerTensor('ConsumedGenerated', 'Emission', consumedGenerated, '1 only if this generated ID was actually fed into a subsequent forward call; terminal tail remains0.'),
    ...integerTensor('ObservedIDs', 'ObservedPosition', observedIDs, 'Exact prefix processed by the final actual forward call; excludes the terminal emitted tail.'),
    ...integerTensor('CallLengths', 'ModelCall', callLengths, 'Actual number of observed token rows in each full-prefix call.'),
    ...integerTensor('CallLastRows', 'ModelCall', callLastRows, 'Actual last computed row used for each decision.'),
    ...integerTensor('OutputPositions', 'Emission', outputPositions, 'Absolute logical output slot selected by each last-row decision; terminal slot has no computed row.'),
    ...integerTensor('SelectedRows', 'Emission', selectedRows, 'Actual selected compact class for each emission.'),
    tensor('SelectedModelProbabilities', [modelCalls], ['Emission'], selectedModelProbabilities, 'Actual unscaled last-row model P gathered at each selected compact class, including sampled non-greedy choices.'),
    ...(s.strategy === 1 ? [tensor('SelectedTemperatureBaseProbabilities', [modelCalls], ['Emission'], selectedTemperatureBaseProbabilities, 'Selected compact-class probabilities from the actual full temperature-scaled base distribution, before filtering.'), tensor('SelectedSamplingProbabilities', [modelCalls], ['Emission'], selectedSamplingProbabilities, 'Actual FinalP gathered at each selected compact class; sampling-policy probability, separate from raw model P.')] : []),
    ...integerTensor('WorkRunning', 'ModelCall', workRunning, 'Actual cumulative number of token rows recomputed, including old-prefix rows.'),
    ...integerTensor('ScoreRunning', 'ModelCall', scoreRunning, 'Actual cumulative full T*T raw query/key score cells, including future masked cells.'),
    ...integerTensor('PendingID', 'PendingTail', [generatedIDs[generatedIDs.length - 1]], 'Final emitted logical ID, not processed by an extra neural call.'),
    ...integerTensor('PendingPosition', 'PendingTail', [resultIDs.length - 1], 'Logical slot of final unprocessed emitted ID; not a fabricated forward position.'),
    ...integerTensor('ResultBytes', 'Bytes', decoded.bytes, 'Actual learned-piece expansions passed to the strict reverse decoder; stopping EOS emits no bytes.'),
  );
  trace.add('finish', 'Keep logical emissions, consumed novel IDs and recomputed work distinct', 'generatedTokens=modelCalls; newTokensConsumed=modelCalls-1; final emitted tail is pending',
    'At most two decisions and a three-observed-token context. All actual forward tensors and steps are retained, with no target, loss, gradient, training or cache operation.',
    { promptTokens: prompt.ids.length, maxNew: s.maxNew, strategy: s.strategy, initialSeed: s.seed },
    { generatedTokens: generatedIDs.length, modelCalls, workTokens, finalSeed: seed, newTokensConsumed, rngDrawCount, logicalResultTokenCount: resultIDs.length, stopCode, resultByteCount: decoded.bytes.length });
  const tokenizerSummaryNames = ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'];
  return snapshot(textResult({
    generatedTokens: generatedIDs.length, modelCalls, workTokens, finalSeed: seed,
    promptTokens: prompt.ids.length, newTokensConsumed, generatedCount: generatedIDs.length, logicalResultTokenCount: resultIDs.length,
    cacheUsed: 0, cacheEntries: 0, stoppedEOS, stopCode, stoppedContext, stoppedBudget, currentObservedLength: observedIDs.length,
    rngDrawCount, scoreCells, pendingTail: 1, pendingID: generatedIDs[generatedIDs.length - 1], pendingPosition: resultIDs.length - 1,
    selectedID: generatedIDs[generatedIDs.length - 1], selectedModelProbability: selectedModelProbabilities[selectedModelProbabilities.length - 1],
    ...(s.strategy === 1 ? { selectedTemperatureBaseProbability: selectedTemperatureBaseProbabilities[selectedTemperatureBaseProbabilities.length - 1], selectedSamplingProbability: selectedSamplingProbabilities[selectedSamplingProbabilities.length - 1] } : {}),
    classCount: V, actualMerges: s.numeric.merges, strategy: s.strategy, temperature: s.temperature, topK: s.topK, topP: s.topP, initialSeed: s.seed, maxNew: s.maxNew,
    B: 1, D: 2, H: 1, Dk: 2, Dv: 2, hiddenWidth: 3, byteBound: 6, contextLimit: 3, resultByteCount: decoded.bytes.length,
    ...callSummary, ...Object.fromEntries(tokenizerSummaryNames.map(key => [`tokenizer_${key}`, prompt.result.outputs[key]])),
  }, trace, tensors, {
    input: s.text, decoded: decoded.decoded,
    strategy: s.strategy === 0 ? 'Greedy: highest actual unscaled computed logit; exact ties retain lowest compact class; zero RNG draws.' : 'Sampling: temperature, full stable P, public-ID score ties, top-k, top-p, final normalization, ascending-public-ID CDF; one LCG draw per decision.',
    stopReason: stoppedEOS ? 'EOS' : stoppedBudget ? 'TOKEN_BUDGET' : 'CONTEXT_LIMIT',
    stopPolicy: 'After appending: EOS first, then maxNew budget, then whether another full-prefix call would exceed three observed tokens.',
    pendingPolicy: 'The final emitted ID is logical output only. It is not fed through an extra forward call, RoPE position, embedding gather or readout.',
    cachePolicy: 'First call is prefill; subsequent call is uncached full-prefix decode at absolute positions 0..T-1. cacheUsed=0, cacheEntries=0.',
    platformPolicy: 'A seed fixes the LCG stream. Elementary-library rounding near filter or CDF boundaries may change a valid token path; each actual saved path needs conditional-witness verification.',
    modelVocabulary: ['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256 (merges>=1)', '4: abab / ID257 (merges=2)'],
    ...Object.fromEntries(Object.entries(prompt.result.texts).map(([key, value]) => [`tokenizer_${key}`, value])),
  }));
}
