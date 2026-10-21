import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from './TextLessonLab';
import TokenView from './TokenView';
import { iv37Controls } from './controls';
import { DEFAULT_IV37, deriveIV37 } from './model/iv37';
import type { DefinedTextResult } from './model/text';

export function exercisesIV37(result: DefinedTextResult): Exercise[] {
  const live = result.steps.find(step => step.id === 'byte_token_0');
  return [
    { id: 'scalar-versus-grapheme', prompt: 'What does this lab mean by a Unicode scalar?',
      options: ['A legal code point, excluding surrogates; one perceived character can contain several scalars', 'Exactly one UTF-16 storage unit, so every emoji counts as two scalars', 'Exactly one UTF-8 byte, so accented letters are always several scalars'], answer: 0,
      explanation: 'A scalar is a Unicode code point in 0..0x10FFFF excluding 0xD800..0xDFFF. UTF-16 may store one scalar in two units, and UTF-8 may encode it in up to four bytes. A grapheme, such as a letter followed by a combining accent, can contain more than one scalar. The lab does not implement grapheme segmentation.' },
    { id: 'utf8-e-233', prompt: 'Scalar é is 233=3×64+41. Which actual UTF-8 bytes encode it?',
      options: ['[233]: use the code point directly as one byte', '[3,41]: store payload groups without the UTF-8 prefix bits', '[195,169]: combine lead prefix 192 with payload 3 and continuation prefix 128 with payload 41'], answer: 2,
      explanation: '233 exceeds the one-byte maximum 127. A two-byte encoding has a 110 lead prefix and a 10 continuation prefix: 192|3=195 (C3), and 128|41=169 (A9). Reverse decoding removes those prefixes and computes 3×64+41=233. The decimal code point is not itself the UTF-8 byte sequence.' },
    { id: 'live-byte-id', prompt: live ? `Saved byte_token_0 has byte=${live.inputs.byte}. Which ID and mechanism apply to this current first source byte?` : `Current input has byteCount=${result.outputs.byteCount} and tokenCount=${result.outputs.tokenCount}. What happened to the first source-byte token?`,
      options: live ? [`${live.inputs.byte}: treat its numeric size as semantic similarity`, `${live.outputs.id}: look up the declared byte vocabulary, where ID equals the byte value`, '512: replace every first byte with EOS automatically'] : ['0: insert a padding byte because every tensor needs a row', `No source-byte token: byteCount is 0; the ${result.outputs.tokenCount} total token(s) come only from the explicit EOS setting`, '512: recognize an invisible literal EOS pattern in empty text'], answer: 1,
      explanation: live ? `The saved lookup is id=byte=${live.outputs.id}. This equality is this lab’s vocabulary declaration, not a claim that IDs encode meaning. Every UTF-8 byte receives its own ID, including zero. EOS is a different reserved item and appears only when the explicit flag requests it.` : `There is no byte_token_0 record because the source contains no bytes. No fake row or byte is inserted. With eos=${result.outputs.eos}, the actual token count is ${result.outputs.tokenCount}; EOS, if enabled, contributes one ID and no decoded text. The zero byte for U+0000 would be real data and would create a lookup record.` },
    { id: 'explicit-eos', prompt: 'Keep a valid text input fixed and switch EOS from off to on. What changes?',
      options: ['Token count increases by 1 because ID 512 is appended; decoded text and source bytes stay identical', 'Source byte count increases by 1 because EOS is UTF-8 byte 512', 'Decoded text gains the literal characters <eos> because reserved IDs are text patterns'], answer: 0,
      explanation: 'EOS=512 is outside the byte-ID range 0..255 and has no text expansion. The decoder requires it exactly once at the tail when eos=1 and strips it before UTF-8 reconstruction. The literal string <eos> always encodes its ordinary text bytes; no input pattern is treated as this reserved item. The same rule works for empty text.' },
    { id: 'normalization-counterexample', prompt: 'Compare precomposed é with e followed by a combining acute accent. What does exact preservation require?',
      options: ['Make both streams [195,169], because visually similar text must share bytes', 'Reject the combining accent because it is not a standalone English letter', 'Keep [195,169] distinct from [101,204,129], because the lab does not normalize Unicode'], answer: 2,
      explanation: 'Precomposed é is one scalar U+00E9; the decomposed version is U+0065 followed by U+0301. Both are valid Unicode, but their scalar and byte sequences differ. Strict reversible encoding preserves the exact supplied sequence. Visual similarity, grapheme count and byte identity are separate questions; a tokenizer must declare any normalization rather than hiding it.' },
  ];
}
export default function IV37Lab() {
  return <TextLessonLab id="IV-37" title="From Unicode Text to Token IDs" initial={{ ...DEFAULT_IV37 }} controls={iv37Controls} derive={deriveIV37} exercises={exercisesIV37}
    projection={(result, selectedStep) => <TokenView result={result} lesson="IV-37" selectedStep={selectedStep} />}>
    <p>The reset example Aé🦊 has three scalars but four UTF-16 units: A=65, é=233 and fox=129418. Its bytes are [65,195,169,240,159,166,138], so it has seven byte tokens with EOS off. Edit one symbol, add a space, or clear the text and inspect the actual new counts and reverse decoding.</p>
    <p>For the fox, the UTF-16 pair is D83E,DD8A: high−D800=62 and low−DC00=394, so 62×1024+394+65536=129418. UTF-8 payload groups are [0,31,38,10]. Prefixes produce [F0,9F,A6,8A], decimal [240,159,166,138]. Reverse accumulation gives 0, then 31, then 31×64+38=2022, then 2022×64+10=129418. These same operands are saved in the encoding and decoding records.</p>
    <p>This is a reversible toy byte vocabulary, with no embeddings or training. The next lesson compares scalar, byte and fixed subword vocabularies on the same exact text.</p>
  </TextLessonLab>;
}
