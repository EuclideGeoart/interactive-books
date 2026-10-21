import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from './TextLessonLab';
import TokenView from './TokenView';
import { iv38Controls } from './controls';
import { DEFAULT_IV38, deriveIV38 } from './model/iv38';
import type { DefinedTextResult } from './model/text';

export function exercisesIV38(result: DefinedTextResult): Exercise[] {
  const live = result.steps.find(step => step.id === 'subword_decision_0');
  return [
    { id: 'three-streams', prompt: 'What is compared by the three streams in this lab?',
      options: ['Three actual ID sequences for the same exact text, each decoded independently with its own declared vocabulary', 'Three trained models, ranked by their measured language accuracy', 'Three display styles for one uncomputed token sequence'], answer: 0,
      explanation: 'The character scheme maps each scalar to 1024+codePoint; bytes map each UTF-8 byte to the same-valued ID; greedy subwords choose active dictionary entries and use actual byte fallback. Every stream is computed and decoded. The experiment compares sequence length and possible vocabulary size, without training models, measuring speed or claiming predictive quality.' },
    { id: 'longest-reset', prompt: 'For lower low, all eight subwords active and EOS off, which greedy ID sequence is produced?',
      options: ['[384,101,114,32,384]: choose the shorter low even though lower also matches', '[385,384]: drop the whitespace because it is not a word', '[385,32,384]: choose lower, preserve the space byte, then choose low'], answer: 2,
      explanation: 'At byte offset 0, low (384,width3) and lower (385,width5) match; longest byte expansion chooses 385 and advances to offset5. The space byte 32 matches no dictionary entry, so it becomes fallback ID32. At offset6, low matches and emits384. The result is three tokens, while scalar and byte streams each have nine tokens. No whitespace is discarded.' },
    { id: 'live-subword-choice', prompt: live ? `Saved subword_decision_0 starts at byteOffset=${live.inputs.byteOffset} with candidateMatches=${live.inputs.candidateMatches}. Which current choice and mechanism are correct?` : `Current byteCount=${result.outputs.byteCount} and subwordTokens=${result.outputs.subwordTokens}. Why is there no subword_decision_0?`,
      options: live ? [`${live.outputs.id}: treat the chosen ID as the number of source characters to skip`, `${live.outputs.id}, width ${live.outputs.byteWidth}: use the longest active matching expansion (lower ID on equal length), or one-byte fallback if none matches`, '512, width 0: infer EOS from any unmatched source byte'] : ['An empty source is invalid, so invent a padding token and decision', `There are 0 source bytes to consume; ${result.outputs.subwordTokens} total token(s) arise only from explicit EOS, without a greedy content decision`, 'The entire input was silently truncated into an empty answer'], answer: 1,
      explanation: live ? `Read the saved matched candidate ID/width fields. The chosen actual ID is ${live.outputs.id}; byteWidth=${live.outputs.byteWidth} and nextByteOffset=${live.outputs.nextByteOffset}. A dictionary match consumes its full byte expansion; no match consumes one actual byte. IDs do not specify a character count. All decoders reconstruct text from real IDs, never from a guessed label.` : `The source byte count is zero, so the greedy loop has no byte offset to visit. There is no decision or fake padding. With eos=${result.outputs.eos}, the actual subword count is ${result.outputs.subwordTokens}, and the reconstructed text remains empty. Active vocabulary entries can still exist: possible vocabulary size and tokens in this input are different counts.` },
    { id: 'vocabulary-prefix', prompt: 'Keep lower low fixed with EOS off. Set vocabLimit from 8 to 1. What happens?',
      options: ['[384,101,114,32,384], five tokens: only low remains active, so e and r fall back to bytes', '[385,32,384], three tokens: inactive lower is still allowed because it used to exist', 'An unavailable result: the dictionary must contain every complete word'], answer: 0,
      explanation: 'The active dictionary is exactly the first vocabLimit entries in fixed order. At limit1 only ID384 low is active; lower can no longer be encoded or decoded as ID385. Matching low consumes three bytes, followed by fallback e=101, r=114 and space=32, then another low. At limit0 all nine bytes fall back. This changes no learned parameters and does not measure model quality.' },
    { id: 'unicode-fallback', prompt: 'With the fixed ASCII dictionary and EOS off, how is 猫 represented by the three schemes?',
      options: ['1/1/1 tokens: every displayed character must be one byte', '1/3/0 tokens: delete an unfamiliar scalar from the subword stream', '1/3/3 tokens: one scalar, bytes [231,140,171], and three unmatched-byte fallback IDs'], answer: 2,
      explanation: '猫 is scalar U+732B=29483. Its UTF-8 payloads [7,12,43] give bytes [231,140,171], or E7,8C,AB. The scalar scheme uses one ID. No active ASCII subword matches these bytes, so byte and greedy streams each have three IDs. Each fallback byte need not decode by itself; concatenation followed by strict UTF-8 reconstruction recovers 猫. This counterexample prevents assuming that subwords always shorten every script.' },
  ];
}
export default function IV38Lab() {
  return <TextLessonLab id="IV-38" title="Subwords and Vocabulary Trade-Offs" initial={{ ...DEFAULT_IV38 }} controls={iv38Controls} derive={deriveIV38} exercises={exercisesIV38}
    projection={(result, selectedStep) => <TokenView result={result} lesson="IV-38" selectedStep={selectedStep} />}>
    <p>At reset, lower low has bytes [108,111,119,101,114,32,108,111,119]. Scalar IDs add 1024, giving [1132,1135,1143,1125,1138,1056,1132,1135,1143]. Byte IDs equal the nine source bytes. The actual greedy stream [385,32,384] uses lower, a preserved space byte, then low. Reverse expansions concatenate five, one and three bytes before strict UTF-8 decoding.</p>
    <p>Try prefix length 1, then 0: the greedy counts become five and nine with EOS off. Try a, then ab at prefix lengths 7 and 8 to see a real one-byte dictionary entry compete with a longer matching entry. Try é, 猫, a combining accent, a line break, or empty text. Every stream remains visible and every actual reconstruction is checked.</p>
    <p>The fixed dictionary illustrates a trade-off, not an optimal tokenizer or a trained model. Larger possible vocabulary and shorter sequences are different quantities; no embedding-memory, speed or accuracy benchmark is being claimed. The next chapter learns ranked byte-pair merges, whose training and encoding rules differ from this longest-prefix lookup.</p>
  </TextLessonLab>;
}
