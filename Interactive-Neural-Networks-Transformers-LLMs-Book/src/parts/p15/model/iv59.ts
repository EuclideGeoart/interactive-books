import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { decoderState, decoderTrace, evaluateDecoder } from './decoder';

export const DEFAULT_IV59 = Object.freeze({
  token0: 97, token1: 97, positionScale: 0.5,
  q1: 1, k1: 1, v1: 1, o1: 0.5, f1: 0.5,
  q2: 1, k2: 0.5, v2: 1, o2: 0.25, f2: 0.25,
  biasA: 0, biasB: 0, biasEOS: 0,
});

export function deriveIV59(value: unknown): TextResult {
  try {
    const raw = decoderState(value), trace = decoderTrace();
    trace.add('setup', 'Capture the complete two-block decoder toy', 'X0=E[observedIds]+P; Y1=block1(X0); Y2=block2(Y1); logits=Y2*U+bias; probabilities=stableClassSoftmax(logits)',
      'Sixteen actual finite inputs are captured before domains. Both observed positions traverse both pre-norm blocks, every width-three FFN coordinate and the same three-class readout. These owner-authored parameters are hand-set; no training or generation step is hidden.',
      { ...raw }, { ...raw, B: 1, T: 2, D: 2, H: 1, Dk: 2, Dv: 2, M: 3, Vocab: 3, blockCount: 2, rawInputCount: 16 });
    const evaluated = evaluateDecoder(raw, trace, 'decoder'), tensors = evaluated.tensors;
    const { nextTokenId, nextTokenProbability } = evaluated;
    const summary = {
      nextTokenId, nextTokenProbability, blockCount: 2, observedPositions: 2, featureWidth: 2, hiddenWidth: 3, vocabularySize: 3,
      sqrtCalls: evaluated.natives.filter(leaf => leaf.kind === 'sqrt').length,
      expCalls: evaluated.natives.filter(leaf => leaf.kind === 'exp').length,
      nativeElementaryCalls: evaluated.natives.length, frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Recommend from the last observed position', 'nextTokenId=argmaxIds[1]; nextTokenProbability=selectedProbabilities[1]',
      'Copy the selected ID and probability from position one, after both actual blocks. Position zero remains inspectable. Counts describe the declared source graph; they measure neither hardware work nor training, and no token is appended.',
      { lastPosition: 1, index: evaluated.argmaxIndices[1], tokenId: evaluated.argmaxIds[1], probability: evaluated.selectedProbabilities[1] }, summary);
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      graphStages: ['Observed token IDs', 'Embedding lookup', 'Absolute position addition', 'Pre-norm causal block 1', 'Pre-norm causal block 2', 'Three-class readout', 'Stable class probabilities', 'Last-row greedy recommendation'],
      graphTensorIds: ['decoder_TokenIds', 'decoder_Embeddings', 'decoder_Features', 'decoder_block1_Output', 'decoder_block2_Output', 'decoder_Logits', 'decoder_Probabilities', 'decoder_ArgmaxIds'],
      block1NativeIds: evaluated.block1.texts.nativeIds, block1NativeKinds: evaluated.block1.texts.nativeKinds,
      block2NativeIds: evaluated.block2.texts.nativeIds, block2NativeKinds: evaluated.block2.texts.nativeKinds,
      tracePolicy: 'Every actual primitive frame is retained with prefixed block IDs and unchanged kernel label, equation, explanation and operand-key order. The local factory captures finite inputs/outputs once, checks nonempty unique IDs before operands and the 512 cap after operands, then freezes detached frames. Every frame output appears as frameId_key in root outputs; no alias recomputes arithmetic.',
      summaryPolicy: 'nextTokenId is the last observed row selected token ID (VALUE); nextTokenProbability is its unchanged actual probability word. All other primary summaries are integer VALUE source counts. Root nativeIds/nativeKinds bind decoder_NativeArguments input/output rows and decoder_NativeKinds codes; block native tensors/texts bind the identical occurrences again.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV59 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
