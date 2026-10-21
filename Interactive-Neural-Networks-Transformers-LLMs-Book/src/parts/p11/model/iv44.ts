import { finite, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decodeBPEIDs } from '../../p09/model/bpe';
import { EOS, integerTensor, textResult, textTrace, type TextResult, type TextState } from '../../p09/model/text';
import { forwardTiny, tinyTrace } from '../../p10/model/tiny';
import { INFERENCE_DEFAULTS, inferencePrompt, inferenceState } from './inference';

export const DEFAULT_IV44 = INFERENCE_DEFAULTS;
export function deriveIV44(state: TextState): TextResult {
  try {
    const { text, numeric, nextID } = inferenceState(state), prompt = inferencePrompt(text, numeric.merges), trace = tinyTrace();
    const N = prompt.ids.length, stoppedEOS = nextID === EOS ? 1 : 0, resultIDs = [...prompt.ids, nextID];
    trace.add('setup', 'Validate the complete input before interpreting prompt text', 'outer bytes<=6; actual prompt tokens N in {1,2}; nextID is externally supplied',
      'All raw fields validate, including inactive and EOS parameters. The prompt is tokenized once with EOS off. No probability of the external choice is asserted.',
      { ...numeric, nextID }, { utf16Units: text.length, byteBound: 6, promptTokenBound: 2 });
    for (const step of prompt.result.steps) trace.add(`tokenizer_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    const V = 3 + numeric.merges;
    trace.add('class_map', 'Keep public token IDs distinct from model storage rows', 'V=3+merges; active classIDs=prefix([97,98,512,256,257],V)',
      'The same real learned rules supply the prompt and final reverse decoder. Public ID512 does not allocate 513 embeddings.',
      { actualMerges: prompt.result.outputs.actualMerges, vocabularyItems: prompt.result.outputs.vocabularyItems }, { classCount: V });
    const tensors: TensorRecord[] = prompt.result.tensors.map(record => ({ ...record, id: `Tokenizer${record.id}`, provenance: `Prompt BPE with EOS off. ${record.provenance}` }));
    function call(phase: 'Prefill' | 'Decode', ids: number[]) {
      const saved = tinyTrace(), forward = forwardTiny(numeric, ids, saved), prefix = phase.toLowerCase();
      for (const step of saved.steps) trace.add(`${prefix}_${step.id}`, `${phase}: ${step.label}`, step.equation,
        `${phase} uncached inference call. Reused generic forward arithmetic; no target, loss, gradient or cache operation is called here. Kernel explanation: ${step.explanation}`, step.inputs, step.outputs);
      tensors.push(...forward.tensors.map(record => ({ ...record, id: `${phase}${record.id}`, provenance: `${phase} full-prefix inference, absolute positions 0..${ids.length - 1}; inherited kernel provenance: ${record.provenance}` })));
      return forward;
    }
    const prefill = call('Prefill', prompt.ids), before = prefill.rows[N - 1];
    trace.add('append', 'Append exactly the externally selected public ID', 'ResultIDs=PromptIDs followed by nextID; logicalResultTokenCount=N+1',
      'Appending a piece preserves the ID stream even if retokenizing its decoded characters would merge across this boundary.',
      { promptTokens: N, nextID }, { logicalResultTokenCount: resultIDs.length });
    const decodeExecuted = stoppedEOS ? 0 : 1, newTokensConsumed = decodeExecuted, decodeWorkTokens = stoppedEOS ? 0 : N + 1;
    trace.add('stop_decision', 'Apply the declared terminal EOS policy', 'nextID=512 => stop; otherwise recompute the full extended prefix',
      'A stopping EOS enters the logical result only. It triggers no second neural call or EOS embedding gather. A non-EOS call consumes one novel ID but recomputes N+1 rows; no K/V cache is implemented.',
      { nextID, EOS, promptTokens: N }, { stoppedEOS, decodeExecuted, newTokensConsumed, decodeWorkTokens, newPosition: N, cacheUsed: 0, cacheEntries: 0 });
    const comparisonSummary: Record<string, number> = {}, prediction: Record<string, number> = {};
    if (!stoppedEOS) {
      const decode = call('Decode', resultIDs), last = decode.rows[N];
      prediction.decodeNextRow = last.nextRow; prediction.decodeNextID = last.nextID; prediction.decodeNextProbability = last.nextProbability;
      for (const [id, width] of [['Y', 2], ['Logits', V], ['P', V]] as const) {
        const old = prefill.tensors.find(record => record.id === id)!.values as number[];
        const extended = decode.tensors.find(record => record.id === id)!.values as number[];
        const after = extended.slice(0, N * width), differences: number[] = []; let maximum = 0;
        for (let t = 0; t < N; t++) {
          const inputs: Record<string, number> = { t }, outputs: Record<string, number> = {};
          for (let c = 0; c < width; c++) {
            const offset = t * width + c; inputs[`before${c}`] = old[offset]; inputs[`after${c}`] = after[offset];
            const difference = finite(Math.abs(finite(after[offset] - old[offset], 'prefix subtraction')), 'prefix absolute difference');
            differences.push(difference); outputs[`difference${c}`] = difference; maximum = Math.max(maximum, difference); outputs[`runningMax${c}`] = maximum;
          }
          outputs.maxDifference = maximum;
          trace.add(`compare_${id}_${t}`, `Compare saved prior ${id} row ${t}`, 'difference_c=abs(after_c-before_c); runningMax=max(previous,difference_c)',
            'Both operands come from actual saved calls with identical prior IDs, parameters and absolute positions. Differences are computed, never forced to zero. Signed zeros compare equivalently; future masked raw scores need not match.', inputs, outputs);
        }
        comparisonSummary[`prefix${id}MaxDiff`] = maximum;
        const axes = ['PriorPosition', id === 'Y' ? 'D' : 'Class'];
        tensors.push(tensor(`Prefix${id}Before`, [N, width], axes, old, 'Actual complete prefill rows copied from the saved forward tensor.'),
          tensor(`Prefix${id}After`, [N, width], axes, after, 'Actual first N rows copied from the extended-prefix forward tensor.'),
          tensor(`Prefix${id}AbsDiff`, [N, width], axes, differences, 'Computed abs(after-before) for every prior-row coordinate; no synthetic zero fill.'));
      }
      tensors.push(...integerTensor('DecodePositions', 'Position', resultIDs.map((_, t) => t), 'Actual absolute positions consumed by the uncached extended-prefix call.'));
    }
    const reverse = textTrace(), decoded = decodeBPEIDs(resultIDs, prompt.rules, stoppedEOS, 'result', reverse);
    for (const step of reverse.steps) trace.add(step.id, step.label, step.equation, step.explanation, step.inputs, step.outputs);
    tensors.push(...integerTensor('PromptIDs', 'PromptPosition', prompt.ids, 'Actual EOS-off BPE prompt, tokenized once.'),
      ...integerTensor('ResultIDs', 'LogicalPosition', resultIDs, 'Prompt IDs plus exactly the externally supplied ID; a final EOS is logical control only.'),
      ...integerTensor('PrefillPositions', 'Position', prompt.ids.map((_, t) => t), 'Actual absolute positions processed by prefill.'),
      ...integerTensor('ResultBytes', 'Bytes', decoded.bytes, 'Actual strict reverse-decoder expansion bytes; a stopping EOS emits none.'));
    trace.add('finish', 'Keep novel input, total work and actual reconstruction distinct', 'prefillWorkTokens=N; decodeWorkTokens=stoppedEOS?0:N+1; newTokensConsumed=stoppedEOS?0:1',
      'This is a bounded uncached inference walkthrough with hand-set parameters. All probabilities belong to actual model calls; the supplied nextID is not claimed as a model prediction.',
      { promptTokens: N, nextID, stoppedEOS }, { promptTokens: N, newTokensConsumed, prefillWorkTokens: N, decodeWorkTokens, resultByteCount: decoded.bytes.length });
    const tokenizerSummaryNames = ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'];
    return snapshot(textResult({
      promptTokens: N, newTokensConsumed, prefillWorkTokens: N, decodeWorkTokens,
      nextID, logicalResultTokenCount: resultIDs.length, newPosition: N, decodeExecuted, stoppedEOS, cacheUsed: 0, cacheEntries: 0,
      prefillScoreCells: N * N, decodeScoreCells: stoppedEOS ? 0 : (N + 1) * (N + 1), classCount: V, actualMerges: numeric.merges,
      B: 1, D: 2, H: 1, Dk: 2, Dv: 2, hiddenWidth: 3, byteBound: 6,
      prefillNextRow: before.nextRow, prefillNextID: before.nextID, prefillNextProbability: before.nextProbability,
      ...prediction, ...comparisonSummary, resultByteCount: decoded.bytes.length,
      ...Object.fromEntries(tokenizerSummaryNames.map(key => [`tokenizer_${key}`, prompt.result.outputs[key]])),
    }, trace, tensors, {
      input: text, decoded: decoded.decoded, nextIDSource: 'Externally selected observed/chosen ID; not asserted to be the model prediction.',
      stopPolicy: 'EOS512 is a terminal logical marker: no second forward call and no EOS embedding gather.',
      cachePolicy: 'No K/V reuse; a non-EOS call recomputes all N+1 rows at absolute positions 0..N.',
      modelVocabulary: ['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256 (merges>=1)', '4: abab / ID257 (merges=2)'],
      ...Object.fromEntries(Object.entries(prompt.result.texts).map(([key, value]) => [`tokenizer_${key}`, value])),
    }));
  } catch (error) { return snapshot(unavailable(error)); }
}
